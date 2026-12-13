const people = [
  { id: "maya", name: "Maya Chen", age: 26, city: "Brooklyn, NY", image: "assets/maya.svg", online: true, match: "98% match", category: "shorties", tags: ["Design", "Coffee"], about: "Always finding a new coffee spot. Looking for a real connection and someone who laughs at bad puns.", status: "Single", looking: "A relationship", messages: [{ text: "Hey! That book recommendation was exactly what I needed 📚", time: "10:42 AM" }, { text: "I knew you'd like it! Have you made it to the last chapter yet?", time: "10:45 AM", mine: true }, { text: "Almost. Keeping it for my train ride home ☕", time: "10:48 AM" }] },
  { id: "jordan", name: "Jordan Lee", age: 28, city: "Queens, NY", image: "assets/jordan.svg", online: true, match: "92% match", category: "bros", tags: ["Hiking", "Music"], about: "Weekend trail person, weekday playlist maker. Big fan of good conversation.", status: "Single", looking: "Something meaningful", messages: [{ text: "You have to try the trail by the lake this weekend!", time: "Yesterday" }, { text: "Adding it to my list 🌿", time: "Yesterday", mine: true }] },
  { id: "sam", name: "Sam Rivera", age: 25, city: "Manhattan, NY", image: "assets/sam.svg", online: false, match: "89% match", category: "shorties", tags: ["Art", "Travel"], about: "Museum dates and last-minute weekend plans. Hoping to meet someone kind.", status: "Single", looking: "A relationship", messages: [{ text: "The little gallery on Orchard Street is so good.", time: "Mon" }] },
  { id: "noah", name: "Noah Brooks", age: 27, city: "Jersey City, NJ", image: "assets/noah.svg", online: true, match: "87% match", category: "bros", tags: ["Cooking", "Film"], about: "I make too much pasta and have strong opinions about movie endings.", status: "Single", looking: "New connections", messages: [{ text: "Pasta night soon? I'll bring dessert.", time: "Sun" }] },
];

const conversations = [
  { id: "maya", name: "Maya Chen", image: people[0].image, online: true, time: "10:48", preview: "Keeping it for my train ride home ☕", unread: 2 },
  { id: "jordan", name: "Jordan Lee", image: people[1].image, online: true, time: "9:32", preview: "Adding it to my list 🌿" },
  { id: "sam", name: "Sam Rivera", image: people[2].image, online: false, time: "Yesterday", preview: "The little gallery on Orchard Street is so good." },
  { id: "noah", name: "Noah Brooks", image: people[3].image, online: true, time: "Sun", preview: "Pasta night soon? I'll bring dessert." },
];

const clips = [
  { author: "Maya Chen", image: people[0].image, video: "assets/clip-city.svg", caption: "Found my new favorite little corner of the city ☀️", tag: "City moments", likes: "1.2k" },
  { author: "Jordan Lee", image: people[1].image, video: "assets/clip-trail.svg", caption: "A quiet morning on the trail. Needed this reset.", tag: "Outside", likes: "846" },
  { author: "Sam Rivera", image: people[2].image, video: "assets/clip-coast.svg", caption: "Weekend plans: pick a direction and go.", tag: "Little escapes", likes: "2.1k" },
];
const fakeCallerNames = ["Pigeon Parcel Co.", "Moonbeam Pickle Lab", "Intergalactic Burrito Bureau", "Certified Goose Hotline"];

const root = document.querySelector("#view-root");
const modalRoot = document.querySelector("#modal-root");
const toastEl = document.querySelector("#toast");
let activeView = localStorage.getItem("chopchat-view") || "messages";
let activePerson = localStorage.getItem("chopchat-person") || "maya";
let datingIndex = 0;
let clipIndex = 0;
let toastTimer;
let activeFilter = "All";
let datingCategory = "everyone";
let previousFakeNumber = -1;
let mobileChatOpen = false;
let sentMessages;
let deferredInstallPrompt = null;
let windowSettings;
let cameraStream = null;

try {
  windowSettings = JSON.parse(localStorage.getItem("chopchat-window-settings")) || {};
} catch {
  windowSettings = {};
}

const voicePresets = [
  { id: "aria", name: "Aria", gender: "Female", language: "English", pitch: 1.28, rate: 1.02 },
  { id: "nova", name: "Nova", gender: "Female", language: "English", pitch: 1.52, rate: 0.96 },
  { id: "luna", name: "Luna", gender: "Female", language: "Spanish", pitch: 1.18, rate: 0.92 },
  { id: "atlas", name: "Atlas", gender: "Male", language: "English", pitch: 0.72, rate: 0.98 },
  { id: "kai", name: "Kai", gender: "Male", language: "English", pitch: 0.56, rate: 1.06 },
  { id: "rio", name: "Rio", gender: "Male", language: "Portuguese", pitch: 0.82, rate: 0.88 },
];

try {
  sentMessages = JSON.parse(localStorage.getItem("chopchat-messages")) || {};
} catch {
  sentMessages = {};
}
for (const person of people) {
  if (!Array.isArray(sentMessages[person.id])) sentMessages[person.id] = [];
}

function saveState() {
  localStorage.setItem("chopchat-messages", JSON.stringify(sentMessages));
  localStorage.setItem("chopchat-view", activeView);
  localStorage.setItem("chopchat-person", activePerson);
}

function avatar(person, size = "") {
  return `<span class="person-avatar ${size}"><img src="${person.image}" alt="" />${person.online ? '<i class="online-dot"></i>' : ""}</span>`;
}

function setHeader(section, subsection) {
  document.querySelector("#section-label").textContent = section;
  document.querySelector("#subsection-label").textContent = subsection;
}

function heading(kicker, title, description, button = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${description}</p></div>${button}</div>`;
}

function renderMessages() {
  setHeader("Messages", "Inbox");
  const person = people.find(item => item.id === activePerson) || people[0];
  const settings = windowSettings[activePerson] || {};
  const chatStyle = settings.background
    ? ` style="--chat-background:url('${settings.background}')"`
    : "";
  const filtered = conversations.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(document.querySelector("#global-search").value.toLowerCase());
    const matchesFilter = activeFilter === "All" || (activeFilter === "Unread" ? item.unread : item.online);
    return matchesSearch && matchesFilter;
  });
  root.innerHTML = `${heading("YOUR PEOPLE", "Messages", "Your conversations, all in one place.", '<button class="button primary" data-action="new-message"><span class="button-icon">＋</span> New message</button>')}
    <section class="inbox-layout ${mobileChatOpen ? "mobile-chat" : ""}" aria-label="Messages inbox">
      <aside class="inbox-list"><div class="list-header"><strong>Inbox</strong><button class="compose" data-action="new-message" aria-label="Compose message">＋</button></div>
        <div class="filter-row">${["All", "Unread", "Online"].map(filter => `<button class="filter-chip ${activeFilter === filter ? "selected" : ""}" data-filter="${filter}">${filter}</button>`).join("")}</div>
        <div>${filtered.length ? filtered.map(item => `<button class="conversation ${item.id === activePerson ? "selected" : ""}" data-person="${item.id}">${avatar(item)}<span class="conversation-copy"><span class="conversation-top"><strong>${item.name}</strong><time>${item.time}</time></span><span class="conversation-bottom"><span>${item.preview}</span>${item.unread ? `<i class="unread">${item.unread}</i>` : ""}</span></span></button>`).join("") : '<div class="empty-state">No conversations found.</div>'}</div>
      </aside>
      <section class="chat-panel" aria-label="Chat with ${person.name}">
        <header class="chat-header"><button class="mobile-back" data-action="mobile-inbox" aria-label="Back to conversations">‹</button>${avatar(person)}<div class="chat-user"><strong>${person.name}</strong><small>${person.online ? "● Online now" : "Last seen recently"}</small></div><div class="chat-tools"><button data-call="audio" aria-label="Start audio call">⌕</button><button data-call="video" aria-label="Start video call">▣</button><button data-action="chat-info" aria-label="Conversation details">···</button></div></header>
        <div class="chat-body" id="chat-body"><div class="date-divider">Today</div>${[...person.messages, ...sentMessages[person.id]].map(message => `<div class="message ${message.mine ? "mine" : ""}"><div class="message-bubble">${escapeHtml(message.text)}</div><time>${message.time}</time></div>`).join("")}</div>
        <form class="chat-composer" id="message-form"><button type="button" class="composer-tool" data-action="attach" aria-label="Attach a photo">＋</button><input id="message-input" autocomplete="off" placeholder="Write a message..." aria-label="Write a message" /><button type="button" class="composer-tool" data-action="emoji" aria-label="Add emoji">☺</button><button class="send-button" aria-label="Send message">➤</button></form>
      </section>
      <aside class="contact-panel"><div class="contact-title">Contact info</div><div class="contact-profile"><img src="${person.image}" alt="${person.name}" /><strong>${person.name}</strong><small>${person.online ? "● Online now" : "Recently active"}</small></div><div class="contact-actions"><button data-call="audio"><i>⌕</i>Audio</button><button data-call="video"><i>▣</i>Video</button><button data-action="chat-info"><i>♧</i>Profile</button></div><div class="contact-details"><div><div class="detail-label">About</div><div class="detail-value">${person.about}</div></div><div><div class="detail-label">Location</div><div class="detail-value">${person.city}</div></div><div><div class="detail-label">Privacy</div><div class="detail-value">This demo does not use end-to-end encryption.</div></div></div></aside>
    </section>`;
  root.querySelector("#message-form").addEventListener("submit", sendMessage);
  const chatBody = root.querySelector("#chat-body");
  chatBody.scrollTop = chatBody.scrollHeight;
}

function renderDating() {
  setHeader("Dating", "Discover");
  const categoryPeople = datingCategory === "everyone" ? people : people.filter(person => person.category === datingCategory);
  const peopleToShow = [...categoryPeople.slice(datingIndex % Math.max(categoryPeople.length, 1)), ...categoryPeople.slice(0, datingIndex % Math.max(categoryPeople.length, 1))];
  const cards = peopleToShow.map(person => `<article class="dating-card"><img src="${person.image}" alt="${person.name}, ${person.age}" /><span class="match-badge">${person.match}</span><div class="card-copy"><h3>${person.name}, ${person.age}</h3><p>${person.city} · ${person.status}</p><div class="card-tags">${person.tags.map(tag => `<span>${tag}</span>`).join("")}<span>Looking for: ${person.looking}</span></div><div class="card-actions"><button data-profile="${person.id}" aria-label="View ${person.name}'s profile">i</button><button class="like" data-like="${person.id}" aria-label="Like ${person.name}">♡</button><button data-date-message="${person.id}" aria-label="Message ${person.name}">↗</button></div></div></article>`).join("");
  root.innerHTML = `${heading("MEET SOMEONE REAL", "Dating, your way", "Good conversations start with being yourself.", '<button class="button soft" data-action="dating-preferences">⚙ Preferences</button>')}
    <section class="dating-banner"><div class="banner-copy"><div class="eyebrow">CHOPCHAT DATING</div><h1>More than a first impression.</h1><p>Share what matters to you, find your kind of person, and take things at your own pace.</p><button class="button primary" data-action="dating-profile">♡ Your dating profile</button></div><div class="dating-self"><img src="assets/alex.svg" alt="Your profile preview" /><span><b>Alex Morgan</b><small>Your profile</small></span><button data-action="dating-profile" aria-label="Edit your dating profile">✎</button></div></section>
    <div class="dating-filters" role="group" aria-label="Dating profile categories">${[["everyone", "Everyone"], ["bros", "Bros"], ["shorties", "Shorties"]].map(([key, label]) => `<button class="dating-filter ${datingCategory === key ? "selected" : ""}" data-dating-category="${key}">${label}</button>`).join("")}</div>
    <div class="section-heading"><h2>${datingCategory === "everyone" ? "People you might like" : datingCategory === "bros" ? "Bros you might like" : "Shorties you might like"}</h2><button data-action="dating-refresh">See more →</button></div>
    <section class="profile-grid">${cards}</section>
    <div class="how-it-works"><span>✦</span> Everyone shown here is a fictional demo profile. Dating features should be restricted to adults.</div>`;
}

function renderCalls() {
  setHeader("Calls", "Recent");
  const rows = [
    { person: people[0], detail: "Video call · 12 min", time: "Today, 10:12 AM", status: "Outgoing" },
    { person: people[1], detail: "Audio call · 8 min", time: "Yesterday, 6:40 PM", status: "Incoming" },
    { person: people[2], detail: "Video call", time: "Yesterday, 2:05 PM", status: "Missed", missed: true },
    { person: people[3], detail: "Audio call · 24 min", time: "Monday, 9:18 PM", status: "Outgoing" },
  ];
  root.innerHTML = `${heading("STAY IN TOUCH", "Calls", "Email-only account. Calls are designed to connect in-app over the internet; no phone number required.", '<div class="heading-buttons"><button class="button" data-action="fake-call">✦ Fake-call preview</button><button class="button primary" data-action="start-call"><span class="button-icon">＋</span> Start a call</button></div>')}
    <div class="section-heading"><h2>Recent calls</h2><button data-action="clear-calls">Clear history</button></div>
    <section class="call-list">${rows.map(row => `<article class="call-row">${avatar(row.person)}<div class="call-row-info"><strong>${row.person.name}</strong><small>${row.detail} · ${row.time}</small></div><span class="call-status ${row.missed ? "missed" : ""}">${row.status}</span><button class="round-action" data-call="video" data-person-call="${row.person.id}" aria-label="Call ${row.person.name}">▣</button></article>`).join("")}</section>
    <p class="how-it-works"><span>ⓘ</span> Live audio/video is not enabled in this prototype.</p>`;
}

function renderShorts() {
  setHeader("Shorts", "For you");
  const clip = clips[clipIndex];
  root.innerHTML = `${heading("LITTLE MOMENTS, BIG VIBES", "The Shorts", "A tiny window into everyone's world.", '<button class="button" data-action="upload-short">＋ Share a short</button>')}
    <section class="shorts-layout"><article class="video-card"><img src="${clip.video}" alt="Short video preview: ${clip.caption}" /><div class="video-top"><span class="video-pill">▶ &nbsp; SHORT ${clipIndex + 1} / ${clips.length}</span><span class="video-pill">${clip.tag}</span></div><div class="video-caption"><div class="video-author"><img src="${clip.image}" alt="" />${clip.author} <span>＋</span></div><p>${clip.caption}</p></div><div class="video-progress"><i></i></div></article>
    <div class="video-controls"><div class="eyebrow">MADE FOR THE MOMENT</div><h2>Little things worth sharing.</h2><p>Discover short clips from people you know and profiles you might like. Take a look around.</p><div class="video-actions"><button data-action="clip-like" aria-label="Like short">♡</button><button data-action="clip-comment" aria-label="Comment on short">▢</button><button data-action="clip-share" aria-label="Share short">↗</button></div><div class="section-heading"><span>${clip.likes} likes</span><span>${clipIndex + 1} of ${clips.length}</span></div><button class="button primary" data-action="next-short">Next short &nbsp; →</button><p class="how-it-works"><span>ⓘ</span> Short-video playback is represented by preview images in this demo.</p></div></section>`;
}

function render() {
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === activeView));
  if (activeView === "messages") renderMessages();
  else if (activeView === "dating") renderDating();
  else if (activeView === "calls") renderCalls();
  else renderShorts();
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function sendMessage(event) {
  event.preventDefault();
  const input = root.querySelector("#message-input");
  const text = input.value.trim();
  if (!text) return;
  sentMessages[activePerson].push({ text, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), mine: true });
  saveState();
  renderMessages();
  root.querySelector("#message-input").focus();
  showToast("Message added to this demo conversation.");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function openModal(title, copy, person, primary = "Got it", secondary = "") {
  const profile = person ? `<div class="modal-profile"><img src="${person.image}" alt="" /><span><strong>${person.name}</strong><small>${person.city || ""}</small></span></div>` : "";
  modalRoot.innerHTML = `<div class="modal-backdrop" data-close-modal><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-close-modal aria-label="Close">×</button><div class="eyebrow">CHOPCHAT PREVIEW</div><h2 id="modal-title">${title}</h2><p>${copy}</p>${profile}<div class="modal-actions">${secondary ? `<button class="button" data-close-modal>${secondary}</button>` : ""}<button class="button primary" data-close-modal>${primary}</button></div><div class="disclaimer">This is an interactive front-end prototype. No account, call, message, dating match, or media upload is sent to a service. Production encryption, email sign-in, and live calls need a secure backend.</div></section></div>`;
  modalRoot.querySelector(".modal-close").focus();
}

function openNewMessageModal() {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-close-modal><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-close-modal aria-label="Close">×</button><div class="eyebrow">NEW CONVERSATION</div><h2 id="modal-title">Choose someone</h2><div class="new-message-list">${people.map(person => `<button class="new-message-person" data-start-message="${person.id}">${avatar(person)}<span><strong>${person.name}</strong><small>${person.city}</small></span></button>`).join("")}</div></section></div>`;
  modalRoot.querySelector(".modal-close").focus();
}

function previewAiVoice() {
  if (!("speechSynthesis" in window)) {
    showToast("Voice preview is not supported by this browser.");
    return;
  }
  const index = Number(modalRoot.querySelector("#voice-select").value);
  const preset = voicePresets[index];
  const script = modalRoot.querySelector("#call-script").value.trim();
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(script || "Hello from ChopChat.");
  utterance.pitch = preset.pitch;
  utterance.rate = preset.rate;
  speechSynthesis.speak(utterance);
  showToast(`Previewing ${preset.name}'s voice.`);
}

async function placeAiCall() {
  const destination = modalRoot.querySelector("#destination-number").value.trim();
  const script = modalRoot.querySelector("#call-script").value.trim();
  const consent = modalRoot.querySelector("#call-consent").checked;
  const index = Number(modalRoot.querySelector("#voice-select").value);
  if (!consent) {
    showToast("Confirm consent before placing a call.");
    return;
  }
  if (!/^\+[1-9]\d{7,14}$/.test(destination)) {
    showToast("Enter the destination in international format, such as +12025550100.");
    return;
  }
  if (!script) {
    showToast("Enter a call script.");
    return;
  }
  try {
    const response = await fetch("/api/call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination, script, voiceIndex: index, consent: true })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "The call could not be placed.");
    openModal("Call started", `ChopChat started call SID ${result.callSid}. The recipient will see the configured Twilio number, not a spoofed caller ID.`, null, "Done");
  } catch (error) {
    openModal("Twilio is not configured", `${error.message}\n\nSet TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, and TWILIO_WEBHOOK_BASE_URL, then run ChopChat from the Node server.`, null, "Got it");
  }
}

function openFakeCallGenerator() {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-close-modal><section class="modal call-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-close-modal aria-label="Close">×</button><div class="eyebrow">ROLEPLAY CALL</div><h2 id="modal-title">AI voice call</h2><p>Send a clearly labeled roleplay call through Twilio. Your Twilio number remains visible; ChopChat never spoofs caller ID or impersonates a real business.</p><label class="fake-name-label" for="destination-number">Destination phone number</label><input class="fake-name-select" id="destination-number" type="tel" autocomplete="tel" placeholder="+1 202 555 0100" /><label class="fake-name-label" for="fake-name-select">Caller role</label><select class="fake-name-select" id="fake-name-select">${fakeCallerNames.map(name => `<option>${name}</option>`).join("")}</select><label class="fake-name-label" for="voice-select">AI voice</label><select class="fake-name-select" id="voice-select">${voicePresets.map((voice, index) => `<option value="${index}">${voice.name} · ${voice.gender} · ${voice.language}</option>`).join("")}</select><label class="fake-name-label" for="call-script">Call script</label><textarea class="call-script" id="call-script" rows="3">Hello! This is a fictional ChopChat roleplay call. There is no real business or emergency purpose.</textarea><label class="consent-row"><input id="call-consent" type="checkbox" /> I have permission to call this number and will not use this for impersonation or harassment.</label><div class="modal-actions"><button class="button" data-action="preview-ai-voice">Preview voice</button><button class="button primary" data-action="place-ai-call">Place call</button></div><div class="disclaimer">Requires a configured Twilio account, a Twilio phone number, and a server deployment. No real calls are placed until consent and provider configuration are valid.</div></section></div>`;
  modalRoot.querySelector(".modal-close").focus();
}

function getPerson(id) { return people.find(person => person.id === id); }

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-view]");
  if (nav) {
    activeView = nav.dataset.view;
    saveState();
    render();
    return;
  }
  const conversation = event.target.closest("[data-person]");
  if (conversation) {
    activePerson = conversation.dataset.person;
    mobileChatOpen = true;
    saveState();
    renderMessages();
    return;
  }
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    activeFilter = filter.dataset.filter;
    renderMessages();
    return;
  }
  const datingTab = event.target.closest("[data-dating-category]");
  if (datingTab) {
    datingCategory = datingTab.dataset.datingCategory;
    datingIndex = 0;
    renderDating();
    return;
  }
  const call = event.target.closest("[data-call]");
  if (call) {
    const person = getPerson(call.dataset.personCall || activePerson);
    const type = call.dataset.call === "video" ? "Video" : "Audio";
    openModal(`${type} call`, `A real ${type.toLowerCase()} connection isn't available in this demo. You can still explore how a call screen would begin.`, person, "End call");
    return;
  }
  const profileButton = event.target.closest("[data-profile]");
  if (profileButton) {
    const person = getPerson(profileButton.dataset.profile);
    openModal(`${person.name}, ${person.age}`, `${person.city}\n\nRelationship status: ${person.status}\nLooking for: ${person.looking}\n\n${person.about}`, person, "Close", "Message");
    return;
  }
  const datingMessage = event.target.closest("[data-date-message]");
  if (datingMessage) {
    activePerson = datingMessage.dataset.dateMessage;
    activeView = "messages";
    render();
    showToast(`Opened your conversation with ${getPerson(activePerson).name}.`);
    return;
  }
  const like = event.target.closest("[data-like]");
  if (like) {
    const person = getPerson(like.dataset.like);
    showToast(`You liked ${person.name}'s profile.`);
    return;
  }
  const startMessage = event.target.closest("[data-start-message]");
  if (startMessage) {
    activePerson = startMessage.dataset.startMessage;
    activeView = "messages";
    mobileChatOpen = true;
    modalRoot.innerHTML = "";
    saveState();
    render();
    return;
  }
  if (event.target.matches("[data-close-modal]")) {
    modalRoot.innerHTML = "";
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  const actions = {
    "new-message": () => openNewMessageModal(),
    "profile": () => openModal("Your profile", "Your ChopChat profile and account settings would live here.", null, "Done"),
    "notification": () => openModal("Notifications", "No new notifications. Maya Chen and Jordan Lee are active in your inbox."),
    "install-app": () => installApp(),
    "mobile-inbox": () => { mobileChatOpen = false; renderMessages(); },
    "chat-info": () => openModal("Conversation details", `You're chatting with ${getPerson(activePerson).name}. This preview uses fictional demo profiles.`, getPerson(activePerson)),
    "attach": () => showToast("Photo sharing will be available when connected to a media service."),
    "emoji": () => { const input = root.querySelector("#message-input"); if (input) { input.value += " 🙂"; input.focus(); } },
    "dating-preferences": () => openModal("Your preferences", "Set who you'd like to meet, your age range, and distance. Dating should be available only to adults (18+)."),
    "dating-safety": () => openModal("Your dating profile", "Add photos, a little about yourself, your relationship status, and what you're looking for. Dating should be limited to adults (18+)."),
    "dating-profile": () => openModal("Your dating profile", "Alex Morgan · 27 · Brooklyn, NY\n\nRelationship status: Single\nLooking for: A relationship\nAbout: Coffee walks, good playlists, and spontaneous weekends.\n\nAdd more photos and details to show people what makes you, you.", { name: "Alex Morgan", city: "Brooklyn, NY", image: "assets/alex.svg" }, "Done", "Edit profile"),
    "dating-refresh": () => { datingIndex = (datingIndex + 1) % Math.max(people.length, 1); renderDating(); showToast("Showing more people you might like."); },
    "start-call": () => openModal("Start a call", "Choose a person to start an audio or video call. Live calling needs a media service.", getPerson(activePerson), "Got it"),
    "fake-call": () => openFakeCallGenerator(),
    "preview-ai-voice": () => previewAiVoice(),
    "place-ai-call": () => placeAiCall(),
    "random-fake-name": () => {
      const select = modalRoot.querySelector("#fake-name-select");
      const options = fakeCallerNames.filter(name => name !== select.value);
      select.value = options[Math.floor(Math.random() * options.length)];
    },
    "preview-fake-call": () => {
      const name = modalRoot.querySelector("#fake-name-select").value;
      let suffix;
      do { suffix = Math.floor(Math.random() * 100); } while (suffix === previousFakeNumber);
      previousFakeNumber = suffix;
      const number = `+1 (202) 555-01${String(suffix).padStart(2, "0")}`;
      openModal("Fake call · Simulation", `Caller name: ${name}\nFictional example number: ${number}\n\nThis is only an on-screen app preview. It does not mask or transmit caller ID, impersonate a real business, or place a call.`, null, "Close");
    },
    "clear-calls": () => showToast("Call history is sample content in this demo."),
    "upload-short": () => openModal("Share a short", "Choose a video, add a caption, and share it with your people. Uploads aren't enabled in this prototype."),
    "next-short": () => { clipIndex = (clipIndex + 1) % clips.length; renderShorts(); },
    "clip-like": button => { button.classList.toggle("liked"); button.textContent = button.classList.contains("liked") ? "♥" : "♡"; },
    "clip-comment": () => showToast("Comments will appear here when connected to a service."),
    "clip-share": () => showToast("Share link copied in this demo."),
  };
  actions[action]?.(event.target.closest("[data-action]"));
});

document.querySelector("#global-search").addEventListener("input", () => {
  if (activeView === "messages") renderMessages();
});
document.querySelector("#global-search").addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    event.currentTarget.focus();
  }
  if (event.key === "Escape") {
    event.currentTarget.value = "";
    if (activeView === "messages") renderMessages();
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") modalRoot.innerHTML = "";
});

render();

function installApp() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(() => {
      deferredInstallPrompt = null;
      document.querySelector("#install-button").hidden = true;
    });
  } else {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    openModal(
      "Install ChopChat",
      isIos
        ? "In Safari, tap Share, then choose Add to Home Screen."
        : "Open this page in Chrome, then choose Install app or Add to Home screen.",
      null,
      "Got it"
    );
  }
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.querySelector("#install-button").hidden = false;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
