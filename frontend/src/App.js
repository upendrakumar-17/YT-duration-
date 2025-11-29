import React, { useState } from 'react';
import './App.css';

function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
        const response = await fetch(`http://localhost:5000/watchtime?url=${encodeURIComponent(url)}`);
        const data = await response.json();
      
      if (response.ok) {
        setMessage('Success: ' + (data.message || 'URL processed successfully'));
        setUrl('');
        setResult(data);
      } else {
        setMessage('Error: ' + (data.error || 'Something went wrong'));
      }
    } catch (error) {
      setMessage('Error: Unable to connect to backend');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>YouTube plyaylist length Calculator</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter YouTube URL"
            required
            disabled={loading}
          />
          <button type="submit" disabled={loading || !url}>
            {loading ? 'Processing...' : 'Submit'}
          </button>
        </form>
        {message && <p className="message">{message}</p>}
        {result && (<div className="result">
          <h2>Total duration in minutes:</h2>
          <pre>{result.minutes.toFixed(2)}</pre>
        </div>
        )}
      </header>
    </div>
  );
}

export default App;