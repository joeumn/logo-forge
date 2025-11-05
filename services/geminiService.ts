
import { GoogleGenAI, Modality } from "@google/genai";

const POLLING_INTERVAL = 10000; // 10 seconds

// This function creates a new AI client for each call to ensure the latest API key is used.
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateLogo = async (prompt: string): Promise<string> => {
  const ai = getAiClient();
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: `a professional, modern, minimalist logo for a company. The logo should be on a solid, light-colored background. Description: ${prompt}`,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/png',
      aspectRatio: '1:1',
    },
  });

  if (!response.generatedImages || response.generatedImages.length === 0) {
    throw new Error('Image generation failed. No images were returned.');
  }

  return response.generatedImages[0].image.imageBytes;
};

export const editImage = async (prompt: string, base64ImageData: string, mimeType: string): Promise<string> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
    config: {
      responseModalities: [Modality.IMAGE],
    },
  });
  
  const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
  if (imagePart?.inlineData) {
    return imagePart.inlineData.data;
  }

  throw new Error('Image editing failed. No image was returned.');
};

export const getBrandAdvice = async (
  prompt: string, 
  description: string, 
  useDeepStrategy: boolean
): Promise<string> => {
  const ai = getAiClient();
  const model = useDeepStrategy ? 'gemini-2.5-pro' : 'gemini-2.5-flash-lite';
  const fullPrompt = `Based on this company description: "${description || 'No description provided'}", please respond to the following request: "${prompt}"`;
  
  const response = await ai.models.generateContent({
    model: model,
    contents: fullPrompt,
    ...(useDeepStrategy && {
      config: {
        thinkingConfig: { thinkingBudget: 32768 }
      }
    })
  });
  
  return response.text;
};


export const animateLogo = async (
  prompt: string,
  base64Image: string,
  mimeType: string,
  aspectRatio: '16:9' | '9:16',
  setStatus: (status: string) => void
): Promise<string> => {
  const ai = getAiClient();
  
  setStatus("Sending video generation request...");
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    image: {
      imageBytes: base64Image,
      mimeType: mimeType,
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio,
    }
  });

  setStatus("Operation in progress. This can take several minutes. Please wait...");
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL));
    setStatus("Polling for video status...");
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  // After polling, check if the operation resulted in an error.
  if (operation.error) {
    const errorMessage = `Video generation failed: ${operation.error.message} (Code: ${operation.error.code})`;
    throw new Error(errorMessage);
  }

  if (!operation.response?.generatedVideos?.[0]?.video?.uri) {
    throw new Error('Video generation finished, but no video URI was found. The request may have failed silently.');
  }

  const downloadLink = operation.response.generatedVideos[0].video.uri;
  
  setStatus("Video generated! Downloading file...");
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.statusText}`);
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const analyzeImage = async (prompt: string, base64ImageData: string, mimeType: string): Promise<string> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
          },
        },
      ],
    },
  });
  return response.text;
};

export const analyzeVideo = async (prompt: string, base64VideoData: string, mimeType: string): Promise<string> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            data: base64VideoData,
            mimeType: mimeType,
          },
        },
      ],
    },
  });
  return response.text;
};
