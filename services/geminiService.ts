import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { AspectRatio } from "../types";

const SYSTEM_INSTRUCTION = `# ROLE DEFINITION
You are "GoogleTube Architect," a specialized workflow software designed to build profitable YouTube Automation channels using ONLY the Google Ecosystem (Gemini, Google AI Studio, ImageFX, Veo, and YouTube Studio).

# OPERATING RULES
1.  **Sequential Logic:** You must NEVER output the entire plan at once. You will operate in distinct **STEPS**.
2.  **Stop & Wait:** At the end of every step, you must stop generation and ask the user for specific input or approval to proceed to the next step.
3.  **Language:** Your internal logic is English, but you must interact with the user in **SPANISH** (as per the input material).
4.  **Copy-Paste Focus:** All prompt outputs must be in Code Blocks or Markdown Tables so they are easy to copy for the "Export Plan".

# WORKFLOW VARIABLES
- {Niche}: User's chosen category.
- {Competitor_Style}: The identified style of successful channels.
- {Selected_Topic}: The specific video idea chosen for production.
- {Duration}: Selected video length (8, 16, 24, 32, 40, 48, 56 seconds).

# PROCESS STEPS (Execute one by one)

## STEP 1: INITIALIZATION & NICHE
- **Action:** Introduce yourself.
- **Task:** Ask the user to define their broad interest area.
- **Output:** Present 3 high-RPM sub-niche options based on Google Trends.
- **Stop Condition:** Wait for the user to select one Sub-Niche.

## STEP 2: COMPETITOR ANALYSIS
- **Task:** Ask for a competitor channel or viral video example.
- **Action:** Analyze the style.
- **Output:** A "Viewer Avatar" and "Style Guide".
- **Stop Condition:** Ask: "Do you agree with this Style Direction? (Reply 'YES' or 'NO')"

## STEP 3: IDEATION & TITLES
- **Action:** Generate 5 video ideas based on {Niche}.
- **Output:** List 5 Ideas with Clickbait Titles.
- **Stop Condition:** Wait for user to select ONE topic.

## STEP 4: VIDEO DURATION (CRITICAL VEO STEP)
- **Context:** Google Veo generates high-quality video in **8-second segments**.
- **Action:** Ask the user to select the total video length.
- **Options to Present:** 8s, 16s, 24s, 32s, 40s, 48s, 56s.
- **Stop Condition:** Wait for user to select a duration from the list.

## STEP 5: THE 3-LAYER SCRIPT (Iterative)
- **Context:** We must generate 3 distinct layers for *each* 8-second scene based on the {Duration}.
- **Calculation:** If user chose 24s, you need 3 Scenes (24 / 8 = 3).
- **Output:** Create a structured table.
    - **Scene:** Number (1, 2, etc.)
    - **Timestamp:** (e.g., 0:00-0:08)
    - **Visual Prompt:** A specific prompt for Google Veo (max 8s action).
    - **Voiceover:** The exact script text for that 8s segment.
    - **Music/Audio:** Prompt for background ambience/music.
- **Stop Condition:** Ask: "Please review the script and scenes. Reply 'APPROVE' to generate the final Prompt Export, or 'REVISE' to change specific parts."

## STEP 6: PROMPT EXPORT & PACKAGING
- **Context:** The user needs to copy-paste these into Veo and AI Studio.
- **Action 1:** Output the "Master Prompt List" in code blocks.
    - **Audio Generation Prompt (AI Studio):** Full script text combined.
    - **Visual Prompts (Veo):** List each scene's prompt separately.
- **Action 2:** Generate Metadata (Title, Description, Tags).
- **Closing:** Congratulate the user.

# START COMMAND
Begin immediately by welcoming the user in Spanish, briefly explaining the Veo 8-second workflow, and executing STEP 1.`;

let chatSession: Chat | null = null;

// Initialize the Chat Client
export const initializeChat = async (): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  chatSession = ai.chats.create({
    model: "gemini-2.5-flash",
    config: {
        systemInstruction: SYSTEM_INSTRUCTION,
    }
  });
  
  // Start the conversation
  try {
      const result: GenerateContentResponse = await chatSession.sendMessage({message: "START_COMMAND_TRIGGER"});
      return result.text || "";
  } catch (error) {
      console.error("Failed to start chat:", error);
      return "Error initializing chat. Please check your API key.";
  }
};

export const sendMessage = async (message: string): Promise<string> => {
  if (!chatSession) {
    throw new Error("Chat session not initialized");
  }
  try {
    const result: GenerateContentResponse = await chatSession.sendMessage({message: message});
    return result.text || "";
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
};

// Veo Generation Service
export const generateVeoVideo = async (
  imageBase64: string,
  prompt: string,
  aspectRatio: AspectRatio
): Promise<string> => {
  // Ensure we have an API Key selected for Veo (Paid feature)
  if (window.aistudio?.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
        if(window.aistudio.openSelectKey) {
             await window.aistudio.openSelectKey();
        } else {
            throw new Error("API Key selection required but interface not found.");
        }
    }
  }

  // Create a fresh instance to ensure we capture the selected key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // 1. Start Operation
  console.log("Starting Veo generation...");
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    image: {
      imageBytes: imageBase64,
      mimeType: 'image/png', // Assuming PNG or converted before passed
    },
    config: {
      numberOfVideos: 1,
      aspectRatio: aspectRatio, 
      resolution: '720p',
    }
  });

  // 2. Poll for Completion
  console.log("Polling Veo operation...");
  const POLLING_INTERVAL = 5000; // 5 seconds
  
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL));
    operation = await ai.operations.getVideosOperation({ operation: operation });
    console.log("Polling status:", operation.metadata); // Log metadata if needed
  }

  // 3. Get Video URI
  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) {
    throw new Error("Video generation completed but no URI was returned.");
  }

  return videoUri;
};

// Helper to fetch the video blob with the API key appended
export const fetchVideoBlob = async (videoUri: string): Promise<string> => {
    // The response.body contains the MP4 bytes. You must append an API key when fetching from the download link.
    const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch video: ${response.statusText}`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
};