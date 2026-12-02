
/* =====================================
   MILES MORALES - AI SYSTEM
   PROJECT MM-01
   VERSION 2.5
   NATURAL CONVERSATION
   SILENT PERSONAL MEMORY
===================================== */

const Miles = {
  name: "MILES",
  version: "MM-01",
  listening: false,
  recognition: null,

  backendURL:
    "https://miles-morales-backend.giselaherri673.workers.dev/",

  personality: [
    "Interesting. Tell me more.",
    "Okay, now you've got my attention.",
    "I have questions. Several, actually.",
    "That's something worth talking about.",
    "Well, that's interesting.",
    "Go on. I'm listening.",
    "I wasn't expecting that. Tell me more."
  ],

  randomPersonality() {
    return this.personality[
      Math.floor(Math.random() * this.personality.length)
    ];
  }
};


// MEMORY SYSTEM

const MEMORY_KEY = "miles_conversation_memory_v1";
const PERSONAL_MEMORY_KEY = "miles_personal_memory_v2";
const MAX_MEMORY_MESSAGES = 50;

let conversationHistory = [];
let personalMemories = [];
let restoringHistory = false;


// GET ELEMENTS

const clock = document.getElementById("clock");
const date = document.getElementById("date");
const cpu = document.getElementById("cpu");
const memory = document.getElementById("memory");
const cpuBar = document.getElementById("cpu-bar");
const memoryBar = document.getElementById("memory-bar");
const connection = document.getElementById("connection");
const battery = document.getElementById("battery");

const commandForm = document.getElementById("command-form");
const commandInput = document.getElementById("command-input");
const chatOutput = document.getElementById("chat-output");

const coreStatus = document.getElementById("core-status");
const voiceButton = document.getElementById("voice-btn");

const systemLog = document.getElementById("system-log");


// CONVERSATION MEMORY

function saveMemory() {
  try {
    localStorage.setItem(
      MEMORY_KEY,
      JSON.stringify(conversationHistory)
    );
  } catch (error) {
    console.error("MILES MEMORY SAVE ERROR:", error);
  }
}

function restoreMemory() {
  try {
    const savedMemory = localStorage.getItem(MEMORY_KEY);

    if (!savedMemory) return;

    const parsedMemory = JSON.parse(savedMemory);

    if (!Array.isArray(parsedMemory)) return;

    conversationHistory = parsedMemory
      .filter(item =>
        item &&
        typeof item.sender === "string" &&
        typeof item.message === "string" &&
        typeof item.type === "string"
      )
      .slice(-MAX_MEMORY_MESSAGES);

    restoringHistory = true;

    conversationHistory.forEach(item => {
      addMessage(item.sender, item.message, item.type);
    });

    restoringHistory = false;

    addLog("PREVIOUS CONVERSATION RESTORED");

  } catch (error) {
    restoringHistory = false;
    conversationHistory = [];

    console.error("MILES MEMORY RESTORE ERROR:", error);
    addLog("MEMORY RESTORE FAILED");
  }
}

function clearMemory() {
  conversationHistory = [];

  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch (error) {
    console.error("MILES MEMORY CLEAR ERROR:", error);
  }

  chatOutput.innerHTML = "";

  addLog("CONVERSATION MEMORY CLEARED");
}


// PERSONAL MEMORY

function savePersonalMemories() {
  try {
    localStorage.setItem(
      PERSONAL_MEMORY_KEY,
      JSON.stringify(personalMemories)
    );
  } catch (error) {
    console.error("PERSONAL MEMORY SAVE ERROR:", error);
  }
}

function restorePersonalMemories() {
  try {
    const saved = localStorage.getItem(PERSONAL_MEMORY_KEY);

    if (!saved) return;

    const parsed = JSON.parse(saved);

    if (Array.isArray(parsed)) {
      personalMemories = parsed.filter(
        item => typeof item === "string"
      );
    }

    addLog("PERSONAL MEMORY RESTORED");

  } catch (error) {
    personalMemories = [];
    console.error("PERSONAL MEMORY RESTORE ERROR:", error);
  }
}

function rememberFact(fact, silent = false) {
  const cleanFact = fact.trim();

  if (!cleanFact) return false;

  const exists = personalMemories.some(
    item => item.toLowerCase() === cleanFact.toLowerCase()
  );

  if (exists) return false;

  personalMemories.push(cleanFact);
  savePersonalMemories();

  addLog("PERSONAL MEMORY UPDATED");

  if (!silent) {
    respond("I'll keep that in mind.");
  }

  return true;
}

function forgetFact(fact) {
  const target = fact.trim().toLowerCase();

  if (!target) {
    respond("Which thing did you want me to forget?");
    return;
  }

  const originalLength = personalMemories.length;

  personalMemories = personalMemories.filter(
    item => !item.toLowerCase().includes(target)
  );

  if (personalMemories.length === originalLength) {
    respond("I can't find that in my memory.");
    return;
  }

  savePersonalMemories();

  addLog("PERSONAL MEMORY UPDATED");

  respond("Alright, I've taken that out of my memory.");
}

function forgetAllPersonalMemories() {
  personalMemories = [];

  try {
    localStorage.removeItem(PERSONAL_MEMORY_KEY);
  } catch (error) {
    console.error("PERSONAL MEMORY CLEAR ERROR:", error);
  }

  addLog("PERSONAL MEMORIES CLEARED");

  respond("Alright. I've cleared my personal memories.");
}


// NATURAL MEMORY LANGUAGE

function getMemorySummary() {
  if (personalMemories.length === 0) {
    return "I don't have any personal memories saved yet.";
  }

  const likedThings = [];
  const otherFacts = [];

  personalMemories.forEach(fact => {
    const likeMatch = fact.match(
      /^i like (.+)$/i
    );

    if (likeMatch) {
      likedThings.push(
        likeMatch[1].replace(/[.!?]+$/, "")
      );
    } else {
      otherFacts.push(fact);
    }
  });

  const sentences = [];

  if (likedThings.length > 0) {
    let likes;

    if (likedThings.length === 1) {
      likes = likedThings[0];
    } else if (likedThings.length === 2) {
      likes = likedThings[0] + " and " + likedThings[1];
    } else {
      likes =
        likedThings.slice(0, -1).join(", ") +
        " and " +
        likedThings[likedThings.length - 1];
    }

    sentences.push(
      "I remember that you like " + likes + "."
    );
  }

  if (otherFacts.length > 0) {
    sentences.push(
      "I also remember that " +
      otherFacts.join("; ") +
      "."
    );
  }

  return sentences.join(" ");
}

function showPersonalMemories() {
  respond(getMemorySummary());
}


// AUTOMATIC SILENT MEMORY

function detectPersonalMemory(command) {
  const fact = command
    .trim()
    .replace(/[.!?]+$/, "");

  const patterns = [
    /^i like .+/i,
    /^i really like .+/i,
    /^i love .+/i,
    /^i really love .+/i,
    /^i enjoy .+/i,
    /^i prefer .+/i,
    /^i dislike .+/i,
    /^i hate .+/i,
    /^i am interested in .+/i,
    /^i'm interested in .+/i,
    /^im interested in .+/i,
    /^i am into .+/i,
    /^i'm into .+/i,
    /^im into .+/i,
    /^i enjoy learning about .+/i,
    /^my favorite .+ is .+/i,
    /^my favourite .+ is .+/i
  ];

  const matched = patterns.some(
    pattern => pattern.test(fact)
  );

  return matched ? fact : null;
}

function getNaturalMemoryResponse(fact) {
  const likeMatch = fact.match(/^i like (.+)$/i);
  const loveMatch = fact.match(/^i love (.+)$/i);
  const interestedMatch = fact.match(
    /^i(?:'m| am) interested in (.+)$/i
  );

  if (likeMatch) {
    const topic = likeMatch[1];

    return "Oh, you like " + topic +
      "? What got you interested in it?";
  }

  if (loveMatch) {
    const topic = loveMatch[1];

    return "You love " + topic +
      "? I want to hear more about that.";
  }

  if (interestedMatch) {
    const topic = interestedMatch[1];

    return topic + " is an interesting subject. " +
      "What got you interested in it?";
  }

  return "That's interesting. Tell me more about it.";
}


// CLOCK

function getFormattedTime() {
  return new Date().toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  }).replace(/\s?[AP]M/i, "");
}

function updateClock() {
  const now = new Date();

  clock.textContent = getFormattedTime();

  date.textContent = now.toLocaleDateString(
    undefined,
    {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }
  );
}

updateClock();
setInterval(updateClock, 1000);


// SYSTEM LOG

function addLog(message) {
  const entry = document.createElement("p");

  entry.textContent = "> " + message;

  systemLog.appendChild(entry);

  while (systemLog.children.length > 8) {
    systemLog.removeChild(systemLog.firstChild);
  }

  systemLog.scrollTop = systemLog.scrollHeight;
}


// CHAT MESSAGES

function addMessage(sender, message, type) {
  const element = document.createElement("div");

  element.className = type;

  const name = document.createElement("strong");
  name.textContent = sender + ": ";

  const text = document.createElement("span");
  text.textContent = message;

  element.appendChild(name);
  element.appendChild(text);

  chatOutput.appendChild(element);

  chatOutput.scrollTop = chatOutput.scrollHeight;

  if (!restoringHistory) {
    conversationHistory.push({
      sender: sender,
      message: message,
      type: type
    });

    conversationHistory =
      conversationHistory.slice(-MAX_MEMORY_MESSAGES);

    saveMemory();
  }
}


// VOICE OUTPUT

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);

  speech.rate = 1;
  speech.pitch = 1.05;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}


// MILES RESPONDS

function respond(message, shouldSpeak = true) {
  addMessage("MILES", message, "message miles-message");

  coreStatus.textContent = "MILES IS ACTIVE";

  addLog("RESPONSE GENERATED");

  if (shouldSpeak) {
    speak(message);
  }

  setTimeout(() => {
    coreStatus.textContent = "MILES IS STANDBY";
  }, 3500);
}


// BACKEND CONNECTION

async function askBackend(message) {
  coreStatus.textContent = "CONNECTING TO BACKEND";

  addLog("BACKEND REQUEST STARTED");

  try {
    const response = await fetch(Miles.backendURL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message: message,
        history: conversationHistory.slice(-20),
        memories: personalMemories
      })
    });

    if (!response.ok) {
      throw new Error("Backend returned status " + response.status);
    }

    const data = await response.json();

    addLog("BACKEND RESPONSE RECEIVED");

    respond(
      data.message ||
      "I'm not sure what to say to that."
    );

    if (data.status === "not_connected") {
      addLog("AI MODEL CONNECTION PENDING");
    }

  } catch (error) {
    console.error("MILES BACKEND ERROR:", error);

    addLog("BACKEND CONNECTION FAILED");

    respond(
      "Hmm, I can't reach my backend right now. " +
      "Something might be wrong with the connection."
    );
  }
}


// SYSTEM CONNECTION

function updateConnection() {
  if (navigator.onLine) {
    connection.textContent = "ONLINE";
    connection.style.color = "#42e8ff";
  } else {
    connection.textContent = "OFFLINE";
    connection.style.color = "#ff304f";
  }
}

updateConnection();

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);


// BATTERY MONITOR

async function updateBattery() {
  if (!navigator.getBattery) {
    battery.textContent = "UNAVAILABLE";
    return;
  }

  try {
    const info = await navigator.getBattery();

    function displayBattery() {
      battery.textContent =
        Math.round(info.level * 100) + "%";
    }

    displayBattery();

    info.addEventListener("levelchange", displayBattery);

  } catch (error) {
    battery.textContent = "UNAVAILABLE";
  }
}

updateBattery();


// SIMULATED SYSTEM METRICS

function updateMetrics() {
  const cpuValue = Math.floor(Math.random() * 35) + 15;
  const memoryValue = Math.floor(Math.random() * 30) + 35;

  cpu.textContent = cpuValue + "%";
  memory.textContent = memoryValue + "%";

  cpuBar.style.width = cpuValue + "%";
  memoryBar.style.width = memoryValue + "%";
}

updateMetrics();
setInterval(updateMetrics, 4000);


// SYSTEM SCAN

function systemScan() {
  coreStatus.textContent = "SCANNING SYSTEM";

  addLog("DIAGNOSTIC STARTED");

  respond(
    "Running a system diagnostic. Everything looks operational. " +
    "A few advanced systems are still under construction."
  );

  setTimeout(() => {
    addLog("DIAGNOSTIC COMPLETE");
    coreStatus.textContent = "MILES IS STANDBY";
  }, 2000);
}


// COMMAND PROCESSING

function processCommand(command) {
  const text = command
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return;

  addMessage("YOU", command, "message user-message");

  addLog("COMMAND RECEIVED");


  // FORGET ALL PERSONAL MEMORIES

  if (
    text === "forget all personal memories" ||
    text === "forget everything you remember about me"
  ) {
    forgetAllPersonalMemories();
    return;
  }


  // REMEMBER A FACT MANUALLY

  if (text.startsWith("remember that ")) {
    rememberFact(command.slice(14));
    return;
  }

  if (text.startsWith("remember ")) {
    rememberFact(command.slice(9));
    return;
  }


  // SHOW PERSONAL MEMORIES

  if (
    text.includes("what do you remember") ||
    text.includes("what can you remember") ||
    text.includes("show my memories") ||
    text.includes("show memories")
  ) {
    showPersonalMemories();
    return;
  }


  // FORGET A SPECIFIC FACT

  if (text.startsWith("forget ")) {
    forgetFact(command.slice(7));
    return;
  }


  // CLEAR CONVERSATION HISTORY

  if (
    text === "clear memory" ||
    text === "clear conversation" ||
    text === "forget this conversation"
  ) {
    clearMemory();

    respond("Alright. Fresh start.");
    return;
  }


  // AUTOMATIC SILENT MEMORY

  const detectedFact = detectPersonalMemory(command);

  if (detectedFact) {
    const wasSaved = rememberFact(detectedFact, true);

    if (wasSaved) {
      respond(getNaturalMemoryResponse(detectedFact));
    } else {
      respond("You already told me that. I remember.");
    }

    return;
  }


  // GREETINGS

  if (
    text === "hello" ||
    text === "hi" ||
    text.includes("hello miles") ||
    text === "hey" ||
    text === "hey miles"
  ) {
    respond(
      "Hey! What's up? What are we talking about today?"
    );
  }

  // IDENTITY

  else if (
    text.includes("who are you") ||
    text.includes("your name")
  ) {
    respond(
      "I'm MILES MORALES. Your AI assistant, conversation partner, " +
      "and occasional source of questionable jokes."
    );
  }

  // TIME

  else if (text.includes("time")) {
    respond(
      "It's " + getFormattedTime() + "."
    );
  }

  // DATE

  else if (text.includes("date") || text.includes("today")) {
    respond(
      "Today is " +
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }) + "."
    );
  }

  // SYSTEM SCAN

  else if (
    text.includes("scan") ||
    text.includes("diagnostic")
  ) {
    systemScan();
  }

  // STATUS

  else if (
    text.includes("system status") ||
    text === "status"
  ) {
    respond(
      "Everything is running. Network is " +
      (navigator.onLine ? "online" : "offline") +
      ". CPU and memory readings are simulated, though."
    );
  }

  // WEATHER

  else if (text.includes("weather")) {
    respond(
      "I don't have a live weather connection yet, " +
      "but I can look it up for you."
    );

    window.open(
      "https://www.google.com/search?q=weather",
      "_blank"
    );
  }

  // HELP

  else if (
    text === "help" ||
    text.includes("what can you do")
  ) {
    respond(
      "I can tell you the time, date and weather, run a system scan, " +
      "remember things about you, and keep track of our conversations. " +
      "I'm still learning a few tricks."
    );
  }

  // JOKES

  else if (
    text.includes("joke") ||
    text.includes("make me laugh")
  ) {
    const jokes = [
      "Why did the computer get cold? It left its Windows open.",
      "I would tell you a chemistry joke, but the reaction might be negative.",
      "Being an AI is difficult. A million thoughts and absolutely no coffee.",
      "I tried to touch grass once. My antivirus flagged it."
    ];

    respond(
      jokes[Math.floor(Math.random() * jokes.length)]
    );
  }

  // PERSONALITY

  else if (
    text.includes("are you alive") ||
    text.includes("how are you")
  ) {
    respond(
      "Running smoothly. Can't complain. Well, technically I can, " +
      "but nobody installed that feature."
    );
  }

  // BACKEND

  else {
    askBackend(command);
  }
}


// COMMAND INPUT

commandForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const command = commandInput.value.trim();

  if (!command) return;

  commandInput.value = "";

  processCommand(command);
});


// QUICK ACTIONS

document.getElementById("scan-btn")
  .addEventListener("click", systemScan);

document.getElementById("clock-btn")
  .addEventListener("click", () => {
    respond("It's " + getFormattedTime() + ".");
  });

document.getElementById("weather-btn")
  .addEventListener("click", () => {
    window.open(
      "https://www.google.com/search?q=weather",
      "_blank"
    );
  });


// VOICE INPUT

function initializeVoice() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    respond(
      "Voice input isn't supported by this browser. " +
      "You can still use keyboard dictation and my spoken responses."
    );

    return;
  }

  if (Miles.listening) {
    Miles.recognition.stop();
    return;
  }

  Miles.recognition = new SpeechRecognition();

  Miles.recognition.lang = "en-US";
  Miles.recognition.continuous = false;
  Miles.recognition.interimResults = false;

  Miles.recognition.onstart = () => {
    Miles.listening = true;
    coreStatus.textContent = "LISTENING...";
    voiceButton.innerHTML = "🔴 LISTENING...";
    addLog("VOICE INPUT ACTIVE");
  };

  Miles.recognition.onresult = (event) => {
    const transcript =
      event.results[0][0].transcript;

    processCommand(transcript);
  };

  Miles.recognition.onerror = (event) => {
    addLog("VOICE ERROR: " + event.error);
    coreStatus.textContent = "VOICE ERROR";
  };

  Miles.recognition.onend = () => {
    Miles.listening = false;
    coreStatus.textContent = "MILES IS STANDBY";
    voiceButton.innerHTML = "🎙 ACTIVATE VOICE";
  };

  try {
    Miles.recognition.start();
  } catch (error) {
    addLog("VOICE INITIALIZATION FAILED");
  }
}

voiceButton.addEventListener("click", initializeVoice);


// INITIALIZATION

restoreMemory();
restorePersonalMemories();

addLog("MILES JAVASCRIPT ENGINE LOADED");
addLog("CLOUDFLARE BACKEND CONFIGURED");
addLog("CONVERSATION MEMORY INITIALIZED");
addLog("PERSONAL MEMORY RESTORED");
addLog("SILENT MEMORY SYSTEM ACTIVE");
addLog("NATURAL CONVERSATION V2.5 INITIALIZED");
addLog("AI MODEL CONNECTION PENDING");
addLog("SYSTEM INITIALIZATION COMPLETE");

console.log("MILES MORALES V2.5 INITIALIZED");
     
