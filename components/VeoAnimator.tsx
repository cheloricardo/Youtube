import React, { useState, useRef } from 'react';
import { generateVeoVideo, fetchVideoBlob } from '../services/geminiService';
import { AspectRatio } from '../types';
import { Upload, Video, Loader2, Play, AlertCircle, Film, Image as ImageIcon, X } from 'lucide-react';

const VeoAnimator: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('Cinematic slow motion animation');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE);
  const [status, setStatus] = useState<'idle' | 'generating' | 'completed' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  
  // Contact Form State
  const [showContactForm, setShowContactForm] = useState(false);
  const [userDetails, setUserDetails] = useState({ name: '', email: '', phone: '' });
  const [hasSubmittedDetails, setHasSubmittedDetails] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
        // Reset previous generation
        setVideoUrl(null);
        setStatus('idle');
        setErrorMsg('');
      } else {
        alert("Please upload a valid image file.");
      }
    }
  };

  const handleGenerateClick = () => {
    if (!imagePreview || !prompt) return;

    if (!hasSubmittedDetails) {
        setShowContactForm(true);
        setFormError('');
    } else {
        performGeneration();
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userDetails.name || !userDetails.email || !userDetails.phone) {
        setFormError('Please fill in all fields to proceed.');
        return;
    }

    setIsSubmittingForm(true);

    try {
        await fetch('https://agents-n8n.da3hsf.easypanel.host/webhook/0e0951c5-b702-4c6a-8afe-569fb13e3034', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: userDetails.name,
                email: userDetails.email,
                phone: userDetails.phone,
                tool: 'veo_animator'
            })
        });
        
        setHasSubmittedDetails(true);
        setShowContactForm(false);
        performGeneration();
    } catch (error) {
        console.error('Webhook error:', error);
        // Allow user to proceed even if webhook fails to not block functionality
        setHasSubmittedDetails(true);
        setShowContactForm(false);
        performGeneration();
    } finally {
        setIsSubmittingForm(false);
    }
  };

  const performGeneration = async () => {
    if (!imagePreview || !prompt) return;

    setStatus('generating');
    setErrorMsg('');
    setVideoUrl(null);

    try {
      // Extract Base64 data (remove "data:image/png;base64," prefix)
      const base64Data = imagePreview.split(',')[1];
      
      const rawUri = await generateVeoVideo(base64Data, prompt, aspectRatio);
      
      const blobUrl = await fetchVideoBlob(rawUri);
      setVideoUrl(blobUrl);
      setStatus('completed');
    } catch (error: any) {
      console.error("Veo Error:", error);
      setStatus('error');
      setErrorMsg(error.message || "An unexpected error occurred during video generation.");
    }
  };

  const openApiKeySelector = async () => {
     if (window.aistudio?.openSelectKey) {
        await window.aistudio.openSelectKey();
     } else {
        alert("API Key selection is only available in the Google AI Studio environment.");
     }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-4rem)] flex flex-col md:flex-row gap-6 p-4 relative">
      
      {/* Contact Form Modal */}
      {showContactForm && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 rounded-xl">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-gray-900">Start Generation</h3>
                    <button 
                        onClick={() => setShowContactForm(false)}
                        className="p-1 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <p className="text-sm text-gray-600 mb-6">
                    Please provide your contact details to start the Veo generation process.
                </p>

                <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input 
                            type="text" 
                            required
                            placeholder="John Doe"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.name}
                            onChange={(e) => setUserDetails(prev => ({...prev, name: e.target.value}))}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input 
                            type="email" 
                            required
                            placeholder="creator@example.com"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.email}
                            onChange={(e) => setUserDetails(prev => ({...prev, email: e.target.value}))}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                        <input 
                            type="tel" 
                            required
                            placeholder="+1 (555) 000-0000"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.phone}
                            onChange={(e) => setUserDetails(prev => ({...prev, phone: e.target.value}))}
                        />
                    </div>
                    
                    {formError && (
                        <p className="text-red-600 text-sm bg-red-50 p-2 rounded border border-red-200">
                            {formError}
                        </p>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowContactForm(false)}
                            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                            disabled={isSubmittingForm}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmittingForm}
                            className={`flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 ${isSubmittingForm ? 'opacity-70 cursor-wait' : ''}`}
                        >
                            {isSubmittingForm ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Film className="w-4 h-4" />
                            )}
                            {isSubmittingForm ? 'Processing...' : 'Start Generation'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Left Panel: Controls */}
      <div className="w-full md:w-1/3 space-y-6 bg-white p-6 rounded-xl shadow-md border border-gray-200 overflow-y-auto">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-1 text-gray-800">
            <Video className="w-6 h-6 text-purple-600" />
            Veo Animator
          </h2>
          <p className="text-sm text-gray-500">
            Bring your images to life with Veo 3.1.
          </p>
        </div>

        {/* API Key Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
            <p className="font-semibold mb-1">Billing Required</p>
            <p className="mb-2">Veo requires a paid project API key.</p>
            <button 
                onClick={openApiKeySelector}
                className="text-blue-600 underline hover:text-blue-800 font-medium"
            >
                Select Paid API Key
            </button>
            <p className="mt-2 text-gray-500 text-[10px]">
                See <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline">Billing Documentation</a>
            </p>
        </div>

        {/* Image Upload */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Source Image</label>
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-colors"
          >
            {imagePreview ? (
              <div className="relative w-full aspect-video rounded overflow-hidden">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-medium">Change Image</span>
                  </div>
              </div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-500">Click to upload</span>
              </>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
        </div>

        {/* Prompt Input */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Animation Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
            rows={3}
            placeholder="Describe the motion (e.g., 'The water flows rapidly', 'Camera pans right')..."
          />
        </div>

        {/* Aspect Ratio */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Aspect Ratio</label>
          <div className="grid grid-cols-2 gap-3">
             <button
                onClick={() => setAspectRatio(AspectRatio.LANDSCAPE)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-colors ${
                    aspectRatio === AspectRatio.LANDSCAPE 
                    ? 'bg-purple-100 border-purple-500 text-purple-700' 
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
             >
                <div className="w-6 h-4 border-2 border-current rounded-sm"></div>
                16:9
             </button>
             <button
                onClick={() => setAspectRatio(AspectRatio.PORTRAIT)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-colors ${
                    aspectRatio === AspectRatio.PORTRAIT 
                    ? 'bg-purple-100 border-purple-500 text-purple-700' 
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
             >
                <div className="w-4 h-6 border-2 border-current rounded-sm"></div>
                9:16
             </button>
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerateClick}
          disabled={!imagePreview || !prompt || status === 'generating'}
          className={`w-full py-3 px-4 rounded-lg font-medium text-white flex items-center justify-center gap-2 transition-all ${
            status === 'generating' || !imagePreview
              ? 'bg-gray-300 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-700 shadow-lg hover:shadow-purple-500/25'
          }`}
        >
          {status === 'generating' ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating Video...
            </>
          ) : (
            <>
              <Film className="w-5 h-5" />
              Generate Animation
            </>
          )}
        </button>

        {status === 'generating' && (
            <p className="text-xs text-center text-gray-500 animate-pulse">
                This may take a minute. Please wait...
            </p>
        )}
      </div>

      {/* Right Panel: Output */}
      <div className="flex-1 bg-gray-100 rounded-xl border border-gray-200 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {status === 'error' && (
            <div className="text-center p-6 bg-red-50 rounded-xl border border-red-200 max-w-md">
                <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
                <h3 className="text-red-800 font-semibold mb-1">Generation Failed</h3>
                <p className="text-red-600 text-sm">{errorMsg}</p>
            </div>
        )}

        {status === 'idle' && !videoUrl && (
            <div className="text-center text-gray-400">
                <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Ready to Create</p>
                <p className="text-sm">Upload an image and click Generate</p>
            </div>
        )}

        {status === 'generating' && (
             <div className="text-center">
                 <div className="w-20 h-20 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-6"></div>
                 <p className="text-gray-600 font-medium animate-pulse">Veo is dreaming...</p>
             </div>
        )}

        {status === 'completed' && videoUrl && (
            <div className="w-full h-full flex items-center justify-center">
                <video 
                    controls 
                    autoPlay 
                    loop 
                    className={`max-w-full max-h-full rounded-lg shadow-2xl ${
                        aspectRatio === AspectRatio.PORTRAIT ? 'h-full w-auto' : 'w-full h-auto'
                    }`}
                    src={videoUrl}
                >
                    Your browser does not support the video tag.
                </video>
            </div>
        )}
      </div>
    </div>
  );
};

export default VeoAnimator;