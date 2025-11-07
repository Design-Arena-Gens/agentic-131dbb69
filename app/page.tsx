'use client';

import { useState } from 'react';

interface SEOResult {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
}

export default function Home() {
  const [referenceChannels, setReferenceChannels] = useState<string>('https://www.youtube.com/@Top5News4\nhttps://www.youtube.com/@TazaHalaat');
  const [targetVideo, setTargetVideo] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SEOResult | null>(null);
  const [error, setError] = useState<string>('');
  const [analysis, setAnalysis] = useState<string>('');

  const handleAnalyze = async () => {
    if (!targetVideo.trim()) {
      setError('Please enter a target video URL');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setAnalysis('');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          referenceChannels: referenceChannels.split('\n').filter(url => url.trim()),
          targetVideo: targetVideo.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze');
      }

      setResult(data.result);
      setAnalysis(data.analysis);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            YouTube SEO Optimizer
          </h1>
          <p className="text-xl text-gray-600">
            Analyze successful channels and optimize your video's SEO
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Reference YouTube Channels (one per line)
            </label>
            <textarea
              value={referenceChannels}
              onChange={(e) => setReferenceChannels(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              placeholder="https://www.youtube.com/@ChannelName"
            />
            <p className="text-sm text-gray-500 mt-2">
              These channels will be analyzed for their SEO patterns
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Your Video URL to Optimize
            </label>
            <input
              type="text"
              value={targetVideo}
              onChange={(e) => setTargetVideo(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyzing...
              </span>
            ) : (
              'Generate SEO Optimization'
            )}
          </button>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}
        </div>

        {analysis && (
          <div className="bg-blue-50 rounded-2xl shadow-xl p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Channel Analysis</h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-line">{analysis}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Optimized SEO Results</h2>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Optimized Title
              </label>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <p className="text-gray-900 font-medium">{result.title}</p>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(result.title)}
                className="mt-2 text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Copy Title
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Optimized Description
              </label>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <p className="text-gray-900 whitespace-pre-line">{result.description}</p>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(result.description)}
                className="mt-2 text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Copy Description
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Tags
              </label>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex flex-wrap gap-2">
                  {result.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(result.tags.join(', '))}
                className="mt-2 text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Copy Tags
              </button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Hashtags
              </label>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <p className="text-gray-900">{result.hashtags.join(' ')}</p>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(result.hashtags.join(' '))}
                className="mt-2 text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Copy Hashtags
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
