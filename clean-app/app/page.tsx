'use client';

import { useState, useRef } from 'react';

interface DocumentSummary {
  documentId: string;
  date: string;
  type: string;
  siteContext: string;
  contaminantsOfConcern: string[];
  impactedMedia: string[];
  keyActions: string;
  relevanceFlag: 'Relevant' | 'Maybe' | 'Not Relevant';
  fullSummary: string;
}

export default function Home() {
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentFile, setCurrentFile] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [summaries, setSummaries] = useState<DocumentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const pdfFiles = files.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    setUploadedFiles(prev => [...prev, ...pdfFiles]);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    const pdfFiles = files.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    setUploadedFiles(prev => [...prev, ...pdfFiles]);
    setError(null);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setUploadedFiles([]);
    setSummaries([]);
    setError(null);
  };

  const processFiles = async () => {
    if (uploadedFiles.length === 0) return;

    setIsProcessing(true);
    setError(null);
    setProgress(0);

    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];
      setCurrentFile(file.name);
      setProgress(Math.round(((i) / uploadedFiles.length) * 100));

      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/summarize-pdf', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();

        if (data.summary) {
          setSummaries(prev => [...prev, data.summary]);
        } else if (data.error) {
          console.error(`Error processing ${file.name}:`, data.error);
        }
      } catch (err) {
        console.error(`Error processing ${file.name}:`, err);
      }
    }

    setProgress(100);
    setCurrentFile('');
    setIsProcessing(false);
    setUploadedFiles([]);
  };

  const copyReport = () => {
    if (summaries.length === 0) return;

    const text = `# IEPA Document Summary Report
Generated: ${new Date().toLocaleString()}

---

## Document Summaries (${summaries.length})

${summaries.map((s, i) => `
### Document ${i + 1}: ${s.type}
**File:** ${s.documentId}
**Date:** ${s.date}
**Relevance:** ${s.relevanceFlag}

**Site Context:** ${s.siteContext}

**Contaminants of Concern:** ${s.contaminantsOfConcern.length > 0 ? s.contaminantsOfConcern.join(', ') : 'None identified'}

**Impacted Media:** ${s.impactedMedia.length > 0 ? s.impactedMedia.join(', ') : 'None identified'}

**Key Actions:** ${s.keyActions}

**Summary:**
${s.fullSummary}
`).join('\n---\n')}
`;

    navigator.clipboard.writeText(text);
    alert('Report copied to clipboard!');
  };

  const relevantCount = summaries.filter(s => s.relevanceFlag === 'Relevant').length;
  const maybeCount = summaries.filter(s => s.relevanceFlag === 'Maybe').length;
  const notRelevantCount = summaries.filter(s => s.relevanceFlag === 'Not Relevant').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                🏭 IEPA Document Summarizer
              </h1>
              <p className="text-sm text-slate-400">
                AI-powered environmental document analysis
              </p>
            </div>
            {summaries.length > 0 && (
              <button
                onClick={copyReport}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                📋 Copy Report
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Upload Section */}
        <div className="bg-slate-800/50 rounded-2xl p-6 mb-8 border border-slate-700">
          <h2 className="text-lg font-semibold mb-4">Upload PDF Documents</h2>
          
          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-500 hover:bg-slate-800/50 transition-all"
          >
            <div className="text-5xl mb-3">📄</div>
            <p className="text-slate-300 font-medium">Drop PDF files here or click to browse</p>
            <p className="text-sm text-slate-500 mt-1">Supports multiple files</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* File list */}
          {uploadedFiles.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-slate-300">
                  Files to process ({uploadedFiles.length})
                </h3>
                <button
                  onClick={() => setUploadedFiles([])}
                  className="text-sm text-slate-500 hover:text-slate-300"
                >
                  Clear all
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {uploadedFiles.map((file, i) => (
                  <div key={i} className="flex items-center justify-between bg-slate-700/50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-red-400">📑</span>
                      <span className="text-sm truncate max-w-xs">{file.name}</span>
                      <span className="text-xs text-slate-500">
                        ({(file.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <button
                      onClick={() => removeFile(i)}
                      className="text-slate-500 hover:text-red-400 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={processFiles}
                disabled={isProcessing}
                className="mt-4 w-full px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Processing...
                  </>
                ) : (
                  <>
                    🤖 Summarize {uploadedFiles.length} PDF{uploadedFiles.length !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            </div>
          )}

          {/* Progress */}
          {isProcessing && (
            <div className="mt-4 p-4 bg-slate-700/30 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-300">Processing: {currentFile}</span>
                <span className="text-sm text-emerald-400">{progress}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* How to download */}
          <div className="mt-6 p-4 bg-slate-700/30 rounded-xl">
            <h3 className="font-medium text-emerald-400 mb-2">💡 How to get documents from IEPA:</h3>
            <ol className="text-sm text-slate-400 space-y-1 list-decimal list-inside">
              <li>Go to <a href="https://webapps.illinois.gov/EPA/DocumentExplorer" target="_blank" className="text-emerald-400 hover:underline">IEPA Document Explorer</a></li>
              <li>Search for your facility by name or address</li>
              <li>Click the document category to open DocuWare</li>
              <li>Right-click on the document icon → "Download... as PDF without annotations"</li>
              <li>Upload the downloaded PDFs here</li>
            </ol>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-900/30 border border-red-700 rounded-2xl p-4 mb-8">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Results */}
        {summaries.length > 0 && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-emerald-900/50 border border-emerald-700 rounded-lg text-sm">
                  ✅ {relevantCount} Relevant
                </span>
                <span className="px-3 py-1 bg-yellow-900/50 border border-yellow-700 rounded-lg text-sm">
                  ❓ {maybeCount} Maybe
                </span>
                <span className="px-3 py-1 bg-slate-700/50 border border-slate-600 rounded-lg text-sm">
                  ⬜ {notRelevantCount} Not Relevant
                </span>
              </div>
              <button
                onClick={clearAll}
                className="text-sm text-slate-500 hover:text-slate-300"
              >
                Clear results
              </button>
            </div>

            {/* Summaries */}
            <h2 className="text-xl font-semibold">Document Summaries ({summaries.length})</h2>

            <div className="space-y-4">
              {summaries.map((summary, index) => (
                <div
                  key={index}
                  className={`rounded-2xl p-6 border ${
                    summary.relevanceFlag === 'Relevant'
                      ? 'bg-emerald-900/20 border-emerald-700/50'
                      : summary.relevanceFlag === 'Maybe'
                      ? 'bg-yellow-900/20 border-yellow-700/50'
                      : 'bg-slate-800/30 border-slate-700/50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{summary.type}</h3>
                      <p className="text-sm text-slate-400">{summary.documentId}</p>
                      <p className="text-sm text-slate-500">{summary.date}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        summary.relevanceFlag === 'Relevant'
                          ? 'bg-emerald-600'
                          : summary.relevanceFlag === 'Maybe'
                          ? 'bg-yellow-600'
                          : 'bg-slate-600'
                      }`}
                    >
                      {summary.relevanceFlag}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase mb-1">Site Context</h4>
                      <p className="text-sm text-slate-300">{summary.siteContext}</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase mb-1">Key Actions</h4>
                      <p className="text-sm text-slate-300">{summary.keyActions}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 mb-4">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Contaminants</h4>
                      <div className="flex flex-wrap gap-1">
                        {summary.contaminantsOfConcern.length > 0 ? (
                          summary.contaminantsOfConcern.map((c, i) => (
                            <span key={i} className="px-2 py-0.5 bg-red-900/50 text-red-300 rounded text-xs">
                              {c}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 text-xs">None identified</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Impacted Media</h4>
                      <div className="flex flex-wrap gap-1">
                        {summary.impactedMedia.length > 0 ? (
                          summary.impactedMedia.map((m, i) => (
                            <span key={i} className="px-2 py-0.5 bg-blue-900/50 text-blue-300 rounded text-xs">
                              {m}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 text-xs">None identified</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900/50 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Summary</h4>
                    <p className="text-sm text-slate-300 leading-relaxed">{summary.fullSummary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isProcessing && summaries.length === 0 && uploadedFiles.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <h2 className="text-2xl font-bold mb-2">Ready to Analyze</h2>
            <p className="text-slate-400 max-w-md mx-auto">
              Upload IEPA documents to get AI-powered summaries that identify contaminants, 
              impacted media, and key actions.
            </p>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 mt-12">
        <div className="max-w-4xl mx-auto px-4 py-6 text-center text-sm text-slate-500">
          <p>IEPA Document Summarizer • Powered by OpenAI GPT-4</p>
        </div>
      </footer>
    </div>
  );
}
