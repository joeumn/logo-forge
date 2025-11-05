
import React, { useState, useEffect, useCallback } from 'react';
import { marked } from 'marked';
import { generateLogo, animateLogo, editImage, getBrandAdvice, analyzeImage, analyzeVideo } from './services/geminiService';
import Spinner from './components/Spinner';
import { logoStylePresets, animationStylePresets } from './components/presets';
import { logoWizardData as wizardData, animationWizardData } from './components/wizardData';

interface FileData {
  base64: string;
  mimeType: string;
  name: string;
}

const readFileData = (file: File): Promise<FileData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const mimeType = result.substring(5, result.indexOf(';'));
      const base64 = result.split(',')[1];
      resolve({ base64, mimeType, name: file.name });
    };
    reader.onerror = (error) => reject(error);
  });
};

const ApiKeySelector: React.FC<{ onKeySelected: () => void }> = ({ onKeySelected }) => {
  const handleSelectKey = async () => {
    await window.aistudio.openSelectKey();
    onKeySelected();
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen p-4 text-center">
      <h2 className="text-2xl font-bold mb-4">API Key Required for AI Features</h2>
      <p className="mb-6 max-w-lg text-gray-300">
        To use the AI-powered logo generation and video animation features, you need to select an API key. This is a one-time setup.
        Please ensure you have a project with billing enabled.
      </p>
      <button
        onClick={handleSelectKey}
        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-300"
      >
        Select API Key
      </button>
      <a
        href="https://ai.google.dev/gemini-api/docs/billing"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 text-indigo-400 hover:text-indigo-300 underline"
      >
        Learn more about billing
      </a>
    </div>
  );
};

// --- WIZARD COMPONENTS ---
const WizardProgressBar: React.FC<{ currentStep: number; totalSteps: number }> = ({ currentStep, totalSteps }) => (
    <div className="flex items-center gap-2 mb-4">
        <div className="w-full bg-gray-700 rounded-full h-2">
            <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}></div>
        </div>
        <span className="text-sm text-gray-400">{currentStep + 1} / {totalSteps}</span>
    </div>
);

const WizardNav: React.FC<{ currentStep: number; totalSteps: number; setStep: (step: number) => void; isNextDisabled?: boolean }> = ({ currentStep, totalSteps, setStep, isNextDisabled = false }) => (
    <div className="flex justify-between mt-6">
        <button onClick={() => setStep(currentStep - 1)} disabled={currentStep === 0} className="px-4 py-2 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed">
            Back
        </button>
        {currentStep < totalSteps - 1 && (
            <button onClick={() => setStep(currentStep + 1)} disabled={isNextDisabled} className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">
                Next
            </button>
        )}
    </div>
);


const App: React.FC = () => {
  // Common State
  const [logoImage, setLogoImage] = useState<string | null>(null);
  const [imageForAnimation, setImageForAnimation] = useState<string | null>(null);
  const [imageForAnimationMimeType, setImageForAnimationMimeType] = useState<string>('image/png');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'logo' | 'animation' | 'assistant' | 'analysis'>('logo');
  
  // API Key State
  const [isCheckingApiKey, setIsCheckingApiKey] = useState<boolean>(true);
  const [apiKeySelected, setApiKeySelected] = useState<boolean>(false);
  
  // Loading States
  const [isGeneratingLogo, setIsGeneratingLogo] = useState<boolean>(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
  const [videoStatus, setVideoStatus] = useState<string>('');
  const [isEditingImage, setIsEditingImage] = useState<boolean>(false);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState<boolean>(false);
  
  // --- Logo Design State ---
  const [logoCreationMode, setLogoCreationMode] = useState<'prompt' | 'wizard'>('prompt');
  // Prompt Mode State
  const [description, setDescription] = useState<string>('');
  const [logoStylePreset, setLogoStylePreset] = useState<string>(logoStylePresets[0]);
  // Wizard Mode State
  const [logoWizardStep, setLogoWizardStep] = useState(0);
  const [logoWizardState, setLogoWizardState] = useState({
    name: '',
    description: '',
    colorPalette: null as (typeof wizardData.colorPalettes)[0] | null,
    style: '',
    complexity: 5,
    keywords: [] as string[],
  });

  // --- Image Edit State ---
  const [editPrompt, setEditPrompt] = useState<string>('Add a retro, 80s synthwave filter.');
  const [editedLogoImage, setEditedLogoImage] = useState<string | null>(null);
  
  // --- Animation State ---
  const [animationCreationMode, setAnimationCreationMode] = useState<'prompt' | 'wizard'>('prompt');
  // Prompt Mode State
  const [animationStylePreset, setAnimationStylePreset] = useState<string>(animationStylePresets[0]);
  const [customAnimationPrompt, setCustomAnimationPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  // Wizard Mode State
  const [animationWizardStep, setAnimationWizardStep] = useState(0);
  const [animationWizardState, setAnimationWizardState] = useState({
    pace: '',
    mood: '',
    effect: '',
  });

  // --- Brand Assistant State ---
  const [assistantPrompt, setAssistantPrompt] = useState<string>('Suggest 5 taglines for my brand.');
  const [assistantResponse, setAssistantResponse] = useState<string | null>(null);
  const [assistantMode, setAssistantMode] = useState<'quick' | 'deep'>('quick');

  // --- Creative Tools State ---
  const [imageForAnalysis, setImageForAnalysis] = useState<FileData | null>(null);
  const [videoForAnalysis, setVideoForAnalysis] = useState<FileData | null>(null);
  const [analysisPrompt, setAnalysisPrompt] = useState<string>('Describe this in detail. What are the key elements?');
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);


  const checkApiKey = useCallback(async () => {
    setIsCheckingApiKey(true);
    if(window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      setApiKeySelected(hasKey);
    } else {
      setApiKeySelected(true); 
    }
    setIsCheckingApiKey(false);
  }, []);
  
  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);
  
  const handleError = (e: any, context: string) => {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : `An unknown error occurred during ${context}.`;
    setError(errorMessage);
    if (errorMessage.includes('Requested entity was not found')) {
      setError(`API Key not found or invalid for ${context}. Please select your key again.`);
      setApiKeySelected(false);
    }
  };

  const handleLogoGeneration = async () => {
    let fullPrompt = '';
    if (logoCreationMode === 'prompt') {
      if (!description.trim()) {
        setError('Please enter a description for your company.');
        return;
      }
      fullPrompt = `Company description: "${description}". Style: "${logoStylePreset}"`;
    } else { // Wizard mode
      const { name, description, colorPalette, style, complexity, keywords } = logoWizardState;
      if (!name.trim() || !description.trim() || !colorPalette || !style || keywords.length === 0) {
        setError('Please complete all steps in the wizard before generating.');
        return;
      }
      fullPrompt = `Generate a logo for a business named "${name}". The business is about: "${description}". 
      Use a color palette inspired by ${colorPalette.name} (${colorPalette.colors.join(', ')}).
      The style must be "${style}".
      The complexity should be around a ${complexity} out of 10 (1 is very simple, 10 is very detailed).
      The logo should evoke feelings of: ${keywords.join(', ')}.`;
    }
    
    setError(null);
    setIsGeneratingLogo(true);
    setLogoImage(null);
    setImageForAnimation(null);
    setEditedLogoImage(null);
    setGeneratedVideoUrl(null);
    setActiveTab('logo');

    try {
      const base64Image = await generateLogo(fullPrompt);
      setLogoImage(base64Image);
      setImageForAnimation(base64Image);
      setImageForAnimationMimeType('image/png');
    } catch (e: any) {
      handleError(e, 'logo generation');
    } finally {
      setIsGeneratingLogo(false);
    }
  };
  
  const handleImageEdit = async () => {
    if (!editPrompt.trim() || !imageForAnimation) {
      setError('Please enter an edit prompt and have an image to edit.');
      return;
    }
    setError(null);
    setIsEditingImage(true);
    setActiveTab('logo');
    try {
      const base64Image = await editImage(editPrompt, imageForAnimation, imageForAnimationMimeType);
      setEditedLogoImage(base64Image);
      setImageForAnimation(base64Image); // Automatically use the new edit
      setImageForAnimationMimeType('image/png'); // Assume edit returns a png
    } catch(e) {
      handleError(e, 'image editing');
    } finally {
      setIsEditingImage(false);
    }
  };

  const handleRevertToOriginal = () => {
    if (logoImage) {
      setImageForAnimation(logoImage);
      setImageForAnimationMimeType('image/png');
      setEditedLogoImage(null);
    }
  };

  const handleVideoAnimation = async () => {
    if (!imageForAnimation) {
      setError('Please generate or upload an image to animate.');
      return;
    }
    
    let finalAnimationPrompt = '';
    if (animationCreationMode === 'prompt') {
        const promptFromPreset = animationStylePreset === 'Custom' ? customAnimationPrompt : animationStylePreset;
        if (!promptFromPreset.trim()) {
            setError('Please select an animation preset or write a custom prompt.');
            return;
        }
        finalAnimationPrompt = promptFromPreset;
    } else { // Wizard mode
        const { pace, mood, effect } = animationWizardState;
        if (!pace || !mood || !effect) {
            setError('Please complete all steps in the animation wizard.');
            return;
        }
        finalAnimationPrompt = `Animate this logo. The pace of the animation should be ${pace}. The overall mood should feel ${mood}. The core visual effect should be a ${effect}.`;
    }

    setError(null);
    setIsGeneratingVideo(true);
    setGeneratedVideoUrl(null);
    setVideoStatus('Initializing...');
    setActiveTab('animation');

    try {
      const videoUrl = await animateLogo(finalAnimationPrompt, imageForAnimation, imageForAnimationMimeType, aspectRatio, setVideoStatus);
      setGeneratedVideoUrl(videoUrl);
    } catch (e: any) {
      handleError(e, 'video generation');
    } finally {
      setIsGeneratingVideo(false);
      setVideoStatus('');
    }
  };

  const handleGetBrandAdvice = async () => {
    if (!assistantPrompt.trim()) {
      setError('Please enter a prompt for the brand assistant.');
      return;
    }
    const companyContext = logoCreationMode === 'prompt' ? description : logoWizardState.description;
    setError(null);
    setIsGeneratingAdvice(true);
    setAssistantResponse(null);
    setActiveTab('assistant');
    try {
      const advice = await getBrandAdvice(assistantPrompt, companyContext, assistantMode === 'deep');
      setAssistantResponse(advice);
    } catch(e) {
      handleError(e, 'brand advice');
    } finally {
      setIsGeneratingAdvice(false);
    }
  };
  
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setError(null);
      setActiveTab('logo');
      try {
        const { base64, mimeType } = await readFileData(file);
        setImageForAnimation(base64);
        setImageForAnimationMimeType(mimeType);
        setLogoImage(base64); 
        setEditedLogoImage(null);
      } catch (e) {
        console.error(e);
        setError('Failed to read the uploaded image.');
      }
    }
  };

  const handleImageAnalysisUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        setVideoForAnalysis(null);
        setAnalysisResult(null);
        setIsAnalyzing(true);
        try {
            const fileData = await readFileData(file);
            setImageForAnalysis(fileData);
        } catch (e) {
            handleError(e, 'reading image for analysis');
        } finally {
            setIsAnalyzing(false);
        }
    }
  };

  const handleVideoAnalysisUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
          setImageForAnalysis(null);
          setAnalysisResult(null);
          setIsAnalyzing(true);
          try {
              const fileData = await readFileData(file);
              setVideoForAnalysis(fileData);
          } catch (e) {
              handleError(e, 'reading video for analysis');
          } finally {
              setIsAnalyzing(false);
          }
      }
  };

  const handleRunAnalysis = async () => {
      if (!analysisPrompt.trim()) {
          setError('Please enter a prompt for the analysis.');
          return;
      }
      setError(null);
      setIsAnalyzing(true);
      setAnalysisResult(null);
      setActiveTab('analysis');
      try {
          let result = '';
          if (imageForAnalysis) {
              result = await analyzeImage(analysisPrompt, imageForAnalysis.base64, imageForAnalysis.mimeType);
          } else if (videoForAnalysis) {
              result = await analyzeVideo(analysisPrompt, videoForAnalysis.base64, videoForAnalysis.mimeType);
          } else {
              throw new Error('No file selected for analysis.');
          }
          setAnalysisResult(result);
      } catch(e) {
          handleError(e, 'creative analysis');
      } finally {
          setIsAnalyzing(false);
      }
  };

  const toggleKeyword = (keyword: string) => {
    setLogoWizardState(prev => {
      const keywords = prev.keywords.includes(keyword)
        ? prev.keywords.filter(k => k !== keyword)
        : [...prev.keywords, keyword];
      return { ...prev, keywords };
    });
  };

  if (isCheckingApiKey) {
    return <div className="flex justify-center items-center h-screen"><Spinner className="w-12 h-12" /></div>;
  }

  if (!apiKeySelected) {
    return <ApiKeySelector onKeySelected={() => { setApiKeySelected(true); checkApiKey(); }} />;
  }
  
  const displayImage = imageForAnimation;
  const logoWizardSteps = 5;
  const animationWizardSteps = 3;
  const downloadFilename = `${(logoWizardState.name || 'animated-logo').replace(/\s+/g, '_')}.mp4`;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
            AI Logo Animator & Brand Suite
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Your all-in-one toolkit to design, refine, animate, and strategize your brand.
          </p>
        </header>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative mb-6" role="alert">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
            <button onClick={() => setError(null)} className="absolute top-0 bottom-0 right-0 px-4 py-3">
                <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Controls Column */}
          <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg flex flex-col gap-8">
            {/* Step 1: Design Logo */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-indigo-500 pb-2">Step 1: Design Your Logo</h2>
              <div className="flex items-center gap-2 p-1 bg-gray-900 rounded-full">
                <button onClick={() => setLogoCreationMode('prompt')} className={`w-full px-3 py-2 text-sm font-semibold rounded-full transition ${logoCreationMode === 'prompt' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>Quick Prompt</button>
                <button onClick={() => setLogoCreationMode('wizard')} className={`w-full px-3 py-2 text-sm font-semibold rounded-full transition ${logoCreationMode === 'wizard' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>Guided Wizard</button>
              </div>

              {logoCreationMode === 'prompt' && (
                <div className="space-y-4 pt-2 animate-fade-in">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-300">Describe your company or brand:</label>
                  <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., 'A tech startup called Nebula focusing on cloud solutions...'" className="w-full h-24 p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 transition" disabled={isGeneratingLogo}/>
                  <label htmlFor="style-preset" className="block text-sm font-medium text-gray-300">Style Preset:</label>
                  <select id="style-preset" value={logoStylePreset} onChange={(e) => setLogoStylePreset(e.target.value)} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 transition">
                    {logoStylePresets.map(preset => <option key={preset} value={preset}>{preset.split(':')[0]}</option>)}
                  </select>
                </div>
              )}
              
              {logoCreationMode === 'wizard' && (
                <div className="pt-2 animate-fade-in">
                  <WizardProgressBar currentStep={logoWizardStep} totalSteps={logoWizardSteps} />
                  {logoWizardStep === 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-gray-200">Core Identity</h3>
                      <label className="block text-sm font-medium text-gray-300">Business Name:</label>
                      <input type="text" value={logoWizardState.name} onChange={e => setLogoWizardState({...logoWizardState, name: e.target.value})} placeholder="e.g., 'Nebula Cloud'" className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg" />
                      <label className="block text-sm font-medium text-gray-300">What does your business do?</label>
                      <textarea value={logoWizardState.description} onChange={e => setLogoWizardState({...logoWizardState, description: e.target.value})} placeholder="e.g., 'We provide innovative and scalable cloud hosting solutions for startups.'" className="w-full h-24 p-3 bg-gray-900 border border-gray-700 rounded-lg" />
                    </div>
                  )}
                  {logoWizardStep === 1 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-gray-200">Color Palette</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {wizardData.colorPalettes.map(palette => (
                          <button key={palette.name} onClick={() => setLogoWizardState({...logoWizardState, colorPalette: palette})} className={`p-3 rounded-lg border-2 ${logoWizardState.colorPalette?.name === palette.name ? 'border-indigo-500 bg-indigo-900/50' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}>
                            <p className="font-semibold text-sm mb-2">{palette.name}</p>
                            <div className="flex h-6">{palette.colors.map(c => <div key={c} style={{backgroundColor: c}} className="w-full first:rounded-l-md last:rounded-r-md"></div>)}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {logoWizardStep === 2 && (
                     <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-gray-200">Style</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {wizardData.logoStyles.map(style => (
                          <button key={style.name} onClick={() => setLogoWizardState({...logoWizardState, style: style.name})} className={`flex flex-col items-center justify-center text-center p-3 rounded-lg border-2 ${logoWizardState.style === style.name ? 'border-indigo-500 bg-indigo-900/50' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}>
                            <div className="w-10 h-10 mb-2 text-indigo-400">{style.icon}</div>
                            <p className="font-semibold text-xs">{style.name}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                   {logoWizardStep === 3 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-gray-200">Complexity</h3>
                       <label htmlFor="complexity" className="block text-sm font-medium text-gray-300">How detailed should the logo be?</label>
                       <div className="flex items-center gap-4">
                         <span className="text-xs">Simple</span>
                         <input id="complexity" type="range" min="1" max="10" value={logoWizardState.complexity} onChange={e => setLogoWizardState({...logoWizardState, complexity: parseInt(e.target.value)})} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
                         <span className="text-xs">Detailed</span>
                       </div>
                       <div className="text-center font-bold text-xl">{logoWizardState.complexity}</div>
                    </div>
                  )}
                  {logoWizardStep === 4 && (
                     <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-gray-200">Brand Keywords</h3>
                      <div className="flex flex-wrap gap-2">
                        {wizardData.brandKeywords.map(keyword => (
                          <button key={keyword} onClick={() => toggleKeyword(keyword)} className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${logoWizardState.keywords.includes(keyword) ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                            {keyword}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <WizardNav currentStep={logoWizardStep} totalSteps={logoWizardSteps} setStep={setLogoWizardStep} />
                </div>
              )}

              <button onClick={handleLogoGeneration} disabled={isGeneratingLogo} className="w-full flex justify-center items-center gap-2 bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-900/50 disabled:cursor-not-allowed transition-colors">
                {isGeneratingLogo ? <><Spinner /> Generating...</> : 'Generate Logo'}
              </button>
            </div>

            {/* Step 2: Edit & Refine */}
            {logoImage && (
              <div className="space-y-4 pt-6 border-t border-gray-700">
                <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-teal-500 pb-2">Step 2: Edit & Refine</h2>
                <label htmlFor="edit-prompt" className="block text-sm font-medium text-gray-300">Edit prompt:</label>
                <textarea id="edit-prompt" value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} className="w-full h-24 p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-teal-500 transition" disabled={isEditingImage}/>
                <div className="flex gap-2">
                  <button onClick={handleImageEdit} disabled={isEditingImage || !imageForAnimation} className="w-full flex justify-center items-center gap-2 bg-teal-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-teal-700 disabled:bg-teal-900/50 disabled:cursor-not-allowed transition-colors">
                    {isEditingImage ? <><Spinner /> Editing...</> : 'Edit Image'}
                  </button>
                  {editedLogoImage && <button onClick={handleRevertToOriginal} className="w-full bg-gray-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors">Revert to Original</button>}
                </div>
              </div>
            )}

            {/* Step 3: Animate Logo */}
            {logoImage && (
               <div className="space-y-4 pt-6 border-t border-gray-700">
                <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-purple-500 pb-2">Step 3: Animate an Image</h2>
                
                <div className="flex items-center gap-2 p-1 bg-gray-900 rounded-full">
                    <button onClick={() => setAnimationCreationMode('prompt')} className={`w-full px-3 py-2 text-sm font-semibold rounded-full transition ${animationCreationMode === 'prompt' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>Quick Prompt</button>
                    <button onClick={() => setAnimationCreationMode('wizard')} className={`w-full px-3 py-2 text-sm font-semibold rounded-full transition ${animationCreationMode === 'wizard' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>Guided Wizard</button>
                </div>

                {animationCreationMode === 'prompt' && (
                    <div className="space-y-4 pt-2 animate-fade-in">
                        <label htmlFor="image-upload" className="block text-sm font-medium text-gray-300 mb-2">Or upload a different image:</label>
                        <input id="image-upload" type="file" accept="image/png, image/jpeg" onChange={handleImageUpload} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-600/20 file:text-purple-300 hover:file:bg-purple-600/30"/>
                        <label htmlFor="animation-preset" className="block text-sm font-medium text-gray-300">Animation Preset:</label>
                        <select id="animation-preset" value={animationStylePreset} onChange={(e) => setAnimationStylePreset(e.target.value)} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 transition">
                        {animationStylePresets.map(preset => <option key={preset} value={preset}>{preset === 'Custom' ? 'Custom' : preset.split(':')[0]}</option>)}
                        </select>
                        
                        {animationStylePreset === 'Custom' && (
                            <div>
                                <label htmlFor="animation-prompt" className="block text-sm font-medium text-gray-300">Custom Animation Prompt:</label>
                                <textarea id="animation-prompt" value={customAnimationPrompt} onChange={(e) => setCustomAnimationPrompt(e.target.value)} placeholder="e.g., 'Animate this logo with a cinematic reveal...'" className="mt-1 w-full h-24 p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 transition" disabled={isGeneratingVideo}/>
                            </div>
                        )}
                    </div>
                )}
                
                {animationCreationMode === 'wizard' && (
                  <div className="pt-2 animate-fade-in">
                    <WizardProgressBar currentStep={animationWizardStep} totalSteps={animationWizardSteps} />
                    {animationWizardStep === 0 && (
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-gray-200">Pace</h3>
                        {animationWizardData.pace.map(item => (
                          <button key={item.name} onClick={() => setAnimationWizardState({...animationWizardState, pace: item.name})} className={`w-full text-left p-3 rounded-lg border-2 ${animationWizardState.pace === item.name ? 'border-purple-500 bg-purple-900/50' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}>
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-xs text-gray-400">{item.description}</p>
                          </button>
                        ))}
                      </div>
                    )}
                    {animationWizardStep === 1 && (
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-gray-200">Mood</h3>
                        <div className="grid grid-cols-2 gap-4">
                        {animationWizardData.mood.map(item => (
                          <button key={item.name} onClick={() => setAnimationWizardState({...animationWizardState, mood: item.name})} className={`text-center p-3 rounded-lg border-2 ${animationWizardState.mood === item.name ? 'border-purple-500 bg-purple-900/50' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}>
                            <p className="font-semibold">{item.name}</p>
                          </button>
                        ))}
                        </div>
                      </div>
                    )}
                    {animationWizardStep === 2 && (
                       <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-gray-200">Core Effect</h3>
                        {animationWizardData.effect.map(item => (
                          <button key={item.name} onClick={() => setAnimationWizardState({...animationWizardState, effect: item.name})} className={`w-full text-left p-3 rounded-lg border-2 ${animationWizardState.effect === item.name ? 'border-purple-500 bg-purple-900/50' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}>
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-xs text-gray-400">{item.description}</p>
                          </button>
                        ))}
                      </div>
                    )}
                    <WizardNav currentStep={animationWizardStep} totalSteps={animationWizardSteps} setStep={setAnimationWizardStep} />
                  </div>
                )}
                
                <div className="space-y-2 pt-4">
                   <span className="text-sm font-medium text-gray-300">Aspect Ratio:</span>
                   <div className="flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="aspectRatio" value="16:9" checked={aspectRatio === '16:9'} onChange={() => setAspectRatio('16:9')} className="form-radio h-4 w-4 text-purple-600 bg-gray-700 border-gray-600 focus:ring-purple-500"/><span>Landscape (16:9)</span></label>
                         <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="aspectRatio" value="9:16" checked={aspectRatio === '9:16'} onChange={() => setAspectRatio('9:16')} className="form-radio h-4 w-4 text-purple-600 bg-gray-700 border-gray-600 focus:ring-purple-500"/><span>Portrait (9:16)</span></label>
                   </div>
                </div>
                <button onClick={handleVideoAnimation} disabled={isGeneratingVideo || !imageForAnimation} className="w-full flex justify-center items-center gap-2 bg-purple-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-purple-700 disabled:bg-purple-900/50 disabled:cursor-not-allowed transition-colors">
                  {isGeneratingVideo ? <><Spinner /> Animating...</> : 'Animate Image'}
                </button>
              </div>
            )}
            
            {/* Brand Assistant */}
            <div className="space-y-4 pt-6 border-t border-gray-700">
              <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-pink-500 pb-2">Brand Assistant</h2>
              <div className="bg-gray-900 p-3 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">Mode:</label>
                  <div className="flex items-center gap-2 p-1 bg-gray-800 rounded-full">
                    <button onClick={() => setAssistantMode('quick')} className={`px-3 py-1 text-sm rounded-full transition ${assistantMode === 'quick' ? 'bg-pink-500 text-white' : 'text-gray-400'}`}>Quick Ideas</button>
                    <button onClick={() => setAssistantMode('deep')} className={`px-3 py-1 text-sm rounded-full transition ${assistantMode === 'deep' ? 'bg-pink-500 text-white' : 'text-gray-400'}`}>Deep Strategy</button>
                  </div>
                </div>
                <p className="text-xs text-gray-500 text-center mb-3">{assistantMode === 'quick' ? 'Fast responses for brainstorming.' : 'Deeper reasoning for complex tasks.'}</p>
                <textarea value={assistantPrompt} onChange={(e) => setAssistantPrompt(e.target.value)} className="w-full h-24 p-3 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-pink-500 transition" disabled={isGeneratingAdvice}/>
              </div>
              <button onClick={handleGetBrandAdvice} disabled={isGeneratingAdvice} className="w-full flex justify-center items-center gap-2 bg-pink-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-pink-700 disabled:bg-pink-900/50 disabled:cursor-not-allowed transition-colors">
                {isGeneratingAdvice ? <><Spinner /> Thinking...</> : 'Get Advice'}
              </button>
            </div>

            {/* Creative Tools */}
            <div className="space-y-4 pt-6 border-t border-gray-700">
              <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-cyan-500 pb-2">Creative Tools</h2>
              <div className="bg-gray-900 p-4 rounded-lg space-y-4">
                  <div>
                      <label htmlFor="image-analysis-upload" className="block text-sm font-medium text-gray-300 mb-2">1. Upload an image or video to analyze:</label>
                      <div className="flex gap-2">
                          <input id="image-analysis-upload" type="file" accept="image/*" onChange={handleImageAnalysisUpload} className="hidden" />
                          <label htmlFor="image-analysis-upload" className="w-full text-center cursor-pointer bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">Upload Image</label>
                          
                          <input id="video-analysis-upload" type="file" accept="video/*" onChange={handleVideoAnalysisUpload} className="hidden" />
                          <label htmlFor="video-analysis-upload" className="w-full text-center cursor-pointer bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">Upload Video</label>
                      </div>
                      {(imageForAnalysis || videoForAnalysis) && (
                          <p className="text-xs text-gray-400 mt-2 truncate">Selected: {(imageForAnalysis || videoForAnalysis)?.name}</p>
                      )}
                  </div>
                  <div>
                      <label htmlFor="analysis-prompt" className="block text-sm font-medium text-gray-300">2. What should I analyze?</label>
                      <textarea id="analysis-prompt" value={analysisPrompt} onChange={(e) => setAnalysisPrompt(e.target.value)} className="mt-1 w-full h-24 p-3 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-cyan-500 transition" disabled={isAnalyzing}/>
                  </div>
              </div>
              <button onClick={handleRunAnalysis} disabled={isAnalyzing || (!imageForAnalysis && !videoForAnalysis)} className="w-full flex justify-center items-center gap-2 bg-cyan-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-cyan-700 disabled:bg-cyan-900/50 disabled:cursor-not-allowed transition-colors">
                {isAnalyzing ? <><Spinner /> Analyzing...</> : 'Run Analysis'}
              </button>
            </div>

          </div>

          {/* Output Column */}
          <div className="bg-gray-800/50 p-2 sm:p-4 rounded-2xl shadow-lg flex flex-col min-h-[500px] lg:min-h-0">
            <div className="flex-shrink-0 border-b border-gray-700">
                <nav className="-mb-px flex gap-2 sm:gap-4 px-2 sm:px-4" aria-label="Tabs">
                    <button onClick={() => setActiveTab('logo')} className={`whitespace-nowrap py-3 px-2 sm:px-4 border-b-2 font-medium text-sm ${activeTab === 'logo' ? 'border-indigo-400 text-indigo-300' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Logo</button>
                    <button onClick={() => setActiveTab('animation')} disabled={!generatedVideoUrl && !isGeneratingVideo} className={`whitespace-nowrap py-3 px-2 sm:px-4 border-b-2 font-medium text-sm disabled:opacity-50 ${activeTab === 'animation' ? 'border-purple-400 text-purple-300' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Animation</button>
                    <button onClick={() => setActiveTab('assistant')} disabled={!assistantResponse && !isGeneratingAdvice} className={`whitespace-nowrap py-3 px-2 sm:px-4 border-b-2 font-medium text-sm disabled:opacity-50 ${activeTab === 'assistant' ? 'border-pink-400 text-pink-300' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Brand Assistant</button>
                    <button onClick={() => setActiveTab('analysis')} disabled={!analysisResult && !isAnalyzing} className={`whitespace-nowrap py-3 px-2 sm:px-4 border-b-2 font-medium text-sm disabled:opacity-50 ${activeTab === 'analysis' ? 'border-cyan-400 text-cyan-300' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Analysis</button>
                </nav>
            </div>
            <div className="flex-grow flex justify-center items-center p-4 overflow-y-auto">
              {isGeneratingLogo && <div className="text-center"><Spinner className="w-12 h-12 mx-auto mb-4" /><p>Generating your masterpiece...</p></div>}
              {isEditingImage && <div className="text-center"><Spinner className="w-12 h-12 mx-auto mb-4" /><p>Applying your edits...</p></div>}

              {activeTab === 'logo' && !isGeneratingLogo && !isEditingImage && (
                displayImage ? <img src={`data:image/png;base64,${displayImage}`} alt="Generated Logo" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" /> : <div className="text-center text-gray-500"><p>Your generated logo will appear here.</p></div>
              )}

              {activeTab === 'animation' && (
                isGeneratingVideo ? <div className="text-center"><Spinner className="w-12 h-12 mx-auto mb-4" /><p className="font-semibold text-lg">Animating your logo...</p><p className="text-gray-400 mt-2">{videoStatus}</p></div>
                : generatedVideoUrl ? (
                  <div className="w-full text-center flex flex-col items-center">
                    <video src={generatedVideoUrl} controls autoPlay loop className={`rounded-lg shadow-2xl w-full ${aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16] max-h-[80vh]'}`}>Your browser does not support the video tag.</video>
                    <a
                      href={generatedVideoUrl}
                      download={downloadFilename}
                      className="mt-4 inline-flex items-center gap-2 bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
                      aria-label="Download Video"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                      Download Video
                    </a>
                  </div>
                )
                : <div className="text-center text-gray-500"><p>Your animation will appear here.</p></div>
              )}

              {activeTab === 'assistant' && (
                isGeneratingAdvice ? <div className="text-center"><Spinner className="w-12 h-12 mx-auto mb-4" /><p>Assistant is thinking...</p></div>
                : assistantResponse ? <div className="prose prose-sm sm:prose-base prose-invert max-w-none w-full text-left" dangerouslySetInnerHTML={{ __html: marked.parse(assistantResponse) }} />
                : <div className="text-center text-gray-500"><p>Advice from the Brand Assistant will appear here.</p></div>
              )}

              {activeTab === 'analysis' && (
                isAnalyzing && !analysisResult ? <div className="text-center"><Spinner className="w-12 h-12 mx-auto mb-4" /><p>Analyzing your content...</p></div>
                : analysisResult ? <div className="prose prose-sm sm:prose-base prose-invert max-w-none w-full text-left" dangerouslySetInnerHTML={{ __html: marked.parse(analysisResult) }} />
                : <div className="text-center text-gray-500"><p>Your analysis will appear here.</p></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
