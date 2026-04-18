import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

interface Prediction {
  prediction: number;
  diagnosis: string;
  confidence: number;
  heatmap: string;
  probabilities: number[];
}

const GAUGE_R = 68;
const GAUGE_C = 2 * Math.PI * GAUGE_R;

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [gaugeOffset, setGaugeOffset] = useState(GAUGE_C);
  const [showHeatmap, setShowHeatmap] = useState(true);

  // Animate gauge arc on prediction change
  useEffect(() => {
    if (prediction) {
      const targetOffset = GAUGE_C * (1 - prediction.confidence);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setGaugeOffset(targetOffset));
      });
    } else {
      setGaugeOffset(GAUGE_C);
    }
  }, [prediction]);

  const processFile = (f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setPrediction(null);
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setPrediction(null);
    setGaugeOffset(GAUGE_C);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/predict`, formData);
      setPrediction(response.data);
    } catch (error) {
      console.error('Error predicting:', error);
      alert('Prediction failed. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    if (!file || !prediction) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('prediction_json', JSON.stringify(prediction));
      
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/report`, formData, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `RetinAI_Report_${prediction.diagnosis}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Report generation failed.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Global paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData) {
        const items = Array.from(e.clipboardData.items);
        const imageItem = items.find(item => item.type.startsWith('image/'));
        if (imageItem) {
          const f = imageItem.getAsFile();
          if (f) processFile(f);
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, []);

  const statusColor = (label: string) => {
    switch (label) {
      case 'normal': return 'var(--normal)';
      case 'diabetes': return 'var(--diabetes)';
      case 'amd': return 'var(--amd)';
      default: return 'var(--accent)';
    }
  };

  const diagnosisText = (label: string) => {
    switch (label) {
      case 'normal': return 'No pathological findings detected in the retinal photograph.';
      case 'diabetes': return 'Indicators consistent with diabetic retinopathy have been detected. Suggest refer patient retinal specialist';
      case 'amd': return 'Signs of age-related macular degeneration have been identified. Suggest refer patient retinal specialist';
      default: return '';
    }
  };

  return (
    <div
      className="app"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Background atmosphere */}
      <div className="bg-effects" aria-hidden="true">
        <div className="bg-noise" />
        <div className="bg-radial" />
      </div>

      {/* Shared hidden file input */}
      <input
        type="file"
        id="file-upload"
        onChange={handleFileChange}
        accept="image/*"
        style={{ display: 'none' }}
      />

      {/* ---- Header ---- */}
      <header className="header">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 48 48" width="48" height="48" fill="none">
            <path d="M8 24c0-8.8 7.2-16 16-16s16 7.2 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M14 24c0 5.5 4.5 10 10 10s10-4.5 10-10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
            <circle cx="24" cy="24" r="3" fill="currentColor" />
          </svg>
          <h1 className="brand-name">
            Retin<span className="brand-highlight">AI</span>
          </h1>
        </div>
        <p className="tagline">Automated Retinal Disease Screening</p>
      </header>

      {/* ---- Main ---- */}
      <main className="main">
        {!preview ? (
          /* ---------- Upload Zone ---------- */
          <section
            className="upload-zone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <label
              htmlFor="file-upload"
              className={`upload-area ${isDragging ? 'dragging' : ''}`}
            >
              <div className="upload-content">
                <svg
                  className="upload-icon"
                  viewBox="0 0 48 48"
                  width="48"
                  height="48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="24" cy="24" r="20" opacity="0.3" />
                  <path d="M24 16v16M16 24h16" />
                </svg>
                <span className="upload-title">Drop retinal photograph</span>
                <span className="upload-hint">or click to browse · PNG, JPG</span>
                <span className="upload-hint">or paste with ⌘V / Ctrl+V</span>
              </div>
            </label>
          </section>
        ) : (
          /* ---------- Analysis View ---------- */
          <section className={`analysis ${prediction ? 'has-results' : ''}`}>
            {prediction && (
              <div className="analysis-controls">
                <button 
                  className={`toggle-btn ${showHeatmap ? 'active' : ''}`}
                  onClick={() => setShowHeatmap(!showHeatmap)}
                >
                  {showHeatmap ? 'Hide Analysis' : 'Show Analysis'}
                </button>
              </div>
            )}

            <div className="visualization-grid">
              {/* Column 1: Original Image */}
              <div className="viewer-panel">
                <div
                  className={`viewer-ring ${loading ? 'scanning' : ''} ${
                    prediction ? `diagnosed-${prediction.diagnosis}` : ''
                  }`}
                >
                  <div className="viewer-frame">
                    <img
                      src={preview}
                      alt="Retinal photograph"
                      className="viewer-img"
                    />
                  </div>
                </div>
                
                {!prediction ? (
                  <div className="viewer-actions">
                    <button onClick={handleClear} className="btn btn-ghost">
                      Clear
                    </button>
                    <label htmlFor="file-upload" className="btn btn-ghost">
                      Change image
                    </label>
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="btn btn-primary"
                    >
                      {loading ? (
                        <>
                          <span className="spinner" />
                          Analyzing
                        </>
                      ) : (
                        'Analyze'
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="viewer-label">Original Scan</div>
                )}
              </div>

              {/* Column 2: PYLON Heatmap */}
              {prediction && showHeatmap && (
                <div className="viewer-panel" style={{ animationDelay: '0.1s' }}>
                  <div className={`viewer-ring diagnosed-${prediction.diagnosis}`}>
                    <div className="viewer-frame">
                      <img
                        src={prediction.heatmap}
                        alt="PYLON Localization"
                        className="viewer-img"
                      />
                    </div>
                  </div>
                  <div className="viewer-label">Pathology Localization</div>
                </div>
              )}
            </div>

            {/* Column 3: Results Panel */}
            {prediction && (
              <div className="results-panel">
                <div className="results-inner">
                  {/* Circular confidence gauge */}
                  <div className="gauge">
                    <svg viewBox="0 0 160 160" className="gauge-svg">
                      <circle
                        cx="80"
                        cy="80"
                        r={GAUGE_R}
                        fill="none"
                        stroke="var(--border-subtle)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r={GAUGE_R}
                        fill="none"
                        strokeWidth="5"
                        strokeLinecap="round"
                        className="gauge-arc"
                        style={{
                          stroke: statusColor(prediction.diagnosis),
                          strokeDasharray: GAUGE_C,
                          strokeDashoffset: gaugeOffset,
                        }}
                      />
                    </svg>
                    <div className="gauge-text">
                      <span className="gauge-value">
                        {(prediction.confidence * 100).toFixed(1)}
                      </span>
                      <span className="gauge-unit">%</span>
                    </div>
                  </div>

                  <span className={`diagnosis-badge ${prediction.diagnosis}`}>
                    {prediction.diagnosis.toUpperCase()}
                  </span>

                  <p className="diagnosis-desc">
                    {diagnosisText(prediction.diagnosis)}
                  </p>

                  <div className="viewer-actions" style={{ marginTop: '12px', flexDirection: 'column', width: '100%', gap: '12px' }}>
                    <button onClick={handleExportReport} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                      Export Clinical Report
                    </button>
                    <label htmlFor="file-upload" className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }}>
                      New Patient Scan
                    </label>
                    <button onClick={handleClear} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }}>
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <p>For clinical screening assistance only — does not replace professional diagnosis</p>
      </footer>
    </div>
  );
}

export default App;
