const express = require("express");
const twilio = require("twilio");
const path = require("path");

const app = express();
app.use(express.json({ limit: "64kb" }));

const voiceMap = [
  { twilio: "Polly.Joanna", language: "en-US" },
  { twilio: "Polly.Kimberly", language: "en-US" },
  { twilio: "Polly.Lucia", language: "es-US" },
  { twilio: "Polly.Matthew", language: "en-US" },
  { twilio: "Polly.Brian", language: "en-GB" },
  { twilio: "Polly.Ruben", language: "pt-BR" },
];

app.post("/api/call", async (req, res) => {
  const { destination, script, voiceIndex, consent } = req.body || {};
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  const webhookBaseUrl = process.env.TWILIO_WEBHOOK_BASE_URL;

  if (!accountSid || !authToken || !from || !webhookBaseUrl) {
    return res.status(503).json({ error: "Twilio environment variables are not configured." });
  }
  if (!consent) {
    return res.status(400).json({ error: "Call consent is required." });
  }
  if (!/^\+[1-9]\d{7,14}$/.test(destination || "")) {
    return res.status(400).json({ error: "Destination must use international phone format." });
  }
  if (!script || script.length > 1000) {
    return res.status(400).json({ error: "Call script must contain 1 to 1000 characters." });
  }

  const voice = voiceMap[Number(voiceIndex)] || voiceMap[0];
  try {
    const client = twilio(accountSid, authToken);
    const call = await client.calls.create({
      to: destination,
      from,
      url: `${webhookBaseUrl.replace(/\/$/, "")}/api/twiml?voice=${encodeURIComponent(voice.twilio)}&language=${encodeURIComponent(voice.language)}&script=${encodeURIComponent(script)}`
    });
    res.json({ callSid: call.sid });
  } catch (error) {
    res.status(502).json({ error: error.message || "Twilio could not place the call." });
  }
});

app.get("/api/twiml", (req, res) => {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();
  const voice = voiceMap.some(item => item.twilio === req.query.voice)
    ? req.query.voice
    : "Polly.Joanna";
  const language = typeof req.query.language === "string" ? req.query.language : "en-US";
  const script = typeof req.query.script === "string"
    ? req.query.script
    : "Hello. This is a fictional ChopChat roleplay call.";
  response.say({ voice, language }, script);
  response.pause({ length: 1 });
  response.hangup();
  res.type("text/xml").send(response.toString());
});

app.use(express.static(path.join(__dirname)));

const port = Number(process.env.PORT) || 8000;
app.listen(port, () => console.log(`ChopChat running on http://localhost:${port}`));
