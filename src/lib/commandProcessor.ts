export interface CommandResult {
  type: 'response' | 'reminder' | 'action';
  text: string;
  action?: string;
  reminderData?: {
    title: string;
    time: string;
    date: string;
  };
}

export function processCommand(command: string): CommandResult {
  const lowerCommand = command.toLowerCase().trim();

  // Time
  if (lowerCommand.includes('what time') || lowerCommand.includes('current time')) {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return { type: 'response', text: `The current time is ${time}.` };
  }

  // Date
  if (lowerCommand.includes('what date') || lowerCommand.includes("today's date") || lowerCommand.includes('what day')) {
    const now = new Date();
    const date = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return { type: 'response', text: `Today is ${date}.` };
  }

  // Reminders
  if (lowerCommand.includes('set a reminder') || lowerCommand.includes('remind me')) {
    const reminderData = parseReminder(command);
    if (reminderData) {
      return {
        type: 'reminder',
        text: `I've set a reminder for "${reminderData.title}" at ${reminderData.time} on ${reminderData.date}.`,
        reminderData,
      };
    }
    return { type: 'response', text: "I couldn't understand the reminder. Try saying 'Set a reminder for 5pm to call mom'." };
  }

  // Calculations
  const calcResult = handleCalculation(lowerCommand);
  if (calcResult) {
    return { type: 'response', text: calcResult };
  }

  // Weather (mock)
  if (lowerCommand.includes('weather')) {
    return { type: 'response', text: "I'd need to connect to a weather API to give you accurate information. For now, I suggest checking your local weather app!" };
  }

  // Jokes
  if (lowerCommand.includes('tell me a joke') || lowerCommand.includes('joke')) {
    const jokes = [
      "Why don't scientists trust atoms? Because they make up everything!",
      "Why did the scarecrow win an award? He was outstanding in his field!",
      "What do you call a fake noodle? An impasta!",
      "Why don't eggs tell jokes? They'd crack each other up!",
      "I told my wife she was drawing her eyebrows too high. She looked surprised.",
    ];
    return { type: 'response', text: jokes[Math.floor(Math.random() * jokes.length)] };
  }

  // Fun facts
  if (lowerCommand.includes('fun fact') || lowerCommand.includes('something interesting')) {
    const facts = [
      "Honey never spoils. Archaeologists have found 3000-year-old honey in Egyptian tombs that's still edible!",
      "Octopuses have three hearts and blue blood.",
      "A day on Venus is longer than a year on Venus.",
      "Bananas are berries, but strawberries aren't!",
      "The shortest war in history lasted 38 to 45 minutes between Britain and Zanzibar.",
    ];
    return { type: 'response', text: facts[Math.floor(Math.random() * facts.length)] };
  }

  // Search
  if (lowerCommand.includes('search for') || lowerCommand.includes('look up') || lowerCommand.includes('google')) {
    const searchTerm = extractSearchTerm(lowerCommand);
    if (searchTerm) {
      return {
        type: 'action',
        text: `Opening a search for "${searchTerm}"...`,
        action: `https://www.google.com/search?q=${encodeURIComponent(searchTerm)}`,
      };
    }
  }

  // Greetings
  if (lowerCommand.includes('hello') || lowerCommand.includes('hi') || lowerCommand.includes('hey')) {
    const greetings = [
      "Hello! How can I help you today?",
      "Hi there! What would you like me to do?",
      "Hey! I'm Ruby, your voice assistant. What can I do for you?",
    ];
    return { type: 'response', text: greetings[Math.floor(Math.random() * greetings.length)] };
  }

  // Thank you
  if (lowerCommand.includes('thank you') || lowerCommand.includes('thanks')) {
    return { type: 'response', text: "You're welcome! Is there anything else I can help you with?" };
  }

  // How are you
  if (lowerCommand.includes('how are you')) {
    return { type: 'response', text: "I'm doing great, thank you for asking! I'm here and ready to help you." };
  }

  // Name
  if (lowerCommand.includes('your name') || lowerCommand.includes('who are you')) {
    return { type: 'response', text: "I'm Ruby, your AI voice assistant. I can help you set reminders, answer questions, and more!" };
  }

  // Default
  return {
    type: 'response',
    text: "I'm not sure how to help with that. Try asking me about the time, setting a reminder, or asking for a joke!",
  };
}

function parseReminder(command: string): { title: string; time: string; date: string } | null {
  const lowerCommand = command.toLowerCase();
  
  // Extract time
  let time = '12:00';
  let date = new Date().toISOString().split('T')[0];

  // Check for tomorrow
  if (lowerCommand.includes('tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    date = tomorrow.toISOString().split('T')[0];
  }

  // Parse time patterns
  const timePatterns = [
    /at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
    /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i,
    /for\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
  ];

  for (const pattern of timePatterns) {
    const match = lowerCommand.match(pattern);
    if (match) {
      let hours = parseInt(match[1]);
      const minutes = match[2] ? match[2] : '00';
      const period = match[3]?.toLowerCase();

      if (period === 'pm' && hours !== 12) {
        hours += 12;
      } else if (period === 'am' && hours === 12) {
        hours = 0;
      }

      time = `${hours.toString().padStart(2, '0')}:${minutes}`;
      break;
    }
  }

  // Extract reminder title
  let title = command;
  
  // Remove common phrases
  const phrasesToRemove = [
    /set a reminder (for|to|at)/gi,
    /remind me (to|at|for)/gi,
    /at \d{1,2}(:\d{2})?\s*(am|pm)?/gi,
    /\d{1,2}(:\d{2})?\s*(am|pm)/gi,
    /tomorrow/gi,
    /today/gi,
  ];

  for (const phrase of phrasesToRemove) {
    title = title.replace(phrase, '');
  }

  title = title.trim();
  
  // Clean up title
  title = title.replace(/^\s*(to|for)\s+/i, '').trim();
  
  if (!title) {
    title = 'Reminder';
  }

  // Capitalize first letter
  title = title.charAt(0).toUpperCase() + title.slice(1);

  return { title, time, date };
}

function handleCalculation(command: string): string | null {
  // Extract numbers and operation
  const patterns = [
    /what['']?s?\s+(\d+(?:\.\d+)?)\s*(plus|\+|and|added to)\s*(\d+(?:\.\d+)?)/i,
    /what['']?s?\s+(\d+(?:\.\d+)?)\s*(minus|-|subtracted from|subtract)\s*(\d+(?:\.\d+)?)/i,
    /what['']?s?\s+(\d+(?:\.\d+)?)\s*(times|\*|multiplied by|x)\s*(\d+(?:\.\d+)?)/i,
    /what['']?s?\s+(\d+(?:\.\d+)?)\s*(divided by|\/|over)\s*(\d+(?:\.\d+)?)/i,
    /calculate\s+(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*(plus|minus|times|divided by|\+|\-|\*|\/)\s*(\d+(?:\.\d+)?)/i,
  ];

  for (const pattern of patterns) {
    const match = command.match(pattern);
    if (match) {
      const num1 = parseFloat(match[1]);
      const operator = match[2].toLowerCase();
      const num2 = parseFloat(match[3]);
      
      let result: number;
      let operatorWord: string;

      if (operator.includes('plus') || operator === '+' || operator.includes('add')) {
        result = num1 + num2;
        operatorWord = 'plus';
      } else if (operator.includes('minus') || operator === '-' || operator.includes('subtract')) {
        result = num1 - num2;
        operatorWord = 'minus';
      } else if (operator.includes('times') || operator === '*' || operator === 'x' || operator.includes('multipl')) {
        result = num1 * num2;
        operatorWord = 'times';
      } else if (operator.includes('divided') || operator === '/' || operator === 'over') {
        if (num2 === 0) {
          return "I can't divide by zero!";
        }
        result = num1 / num2;
        operatorWord = 'divided by';
      } else {
        return null;
      }

      return `${num1} ${operatorWord} ${num2} equals ${result}.`;
    }
  }

  return null;
}

function extractSearchTerm(command: string): string | null {
  const patterns = [
    /search for\s+(.+)/i,
    /look up\s+(.+)/i,
    /google\s+(.+)/i,
  ];

  for (const pattern of patterns) {
    const match = command.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}
