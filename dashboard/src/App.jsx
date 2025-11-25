import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4000';

export default function App() {
  const [logs, setLogs] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Ready');
  const [lastError, setLastError] = useState('');
  const [pollInterval, setPollInterval] = useState(5000);
  const [lastLogCount, setLastLogCount] = useState(0);
  const [attendanceNotification, setAttendanceNotification] = useState(null);
  const [manualTagId, setManualTagId] = useState('');
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [currentTag, setCurrentTag] = useState(null);
  const [newUserName, setNewUserName] = useState('');

  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [logs]
  );

  const fetchLogs = async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/api/logs`);
      const newLogs = data ?? [];
      
      // Sort by created_at DESC to get latest first
      const sortedNewLogs = [...newLogs].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      // Check if new attendance entry detected
      if (sortedNewLogs.length > lastLogCount && lastLogCount > 0) {
        const latestLog = sortedNewLogs[0];
        showAttendanceNotification(latestLog);
      }
      
      setLogs(newLogs);
      setLastLogCount(newLogs.length);
      setLastError('');
    } catch (error) {
      console.error('Failed to fetch logs', error);
      setLastError(error.message ?? 'Failed to fetch logs');
    }
  };

  const showAttendanceNotification = async (log) => {
    const timeStr = new Date(log.created_at).toLocaleTimeString();
    
    // Check if this tag has a name assigned
    let userName = log.user_name;
    
    // If no name is assigned, prompt to add one
    if (!userName) {
      setCurrentTag(log.tag_id);
      setShowNameDialog(true);
      userName = 'Unknown User';
    }
    
    setAttendanceNotification({
      tagId: log.tag_id,
      time: timeStr,
      tech: log.tech || 'Unknown',
      userName: userName
    });
    
    // Play success sound if available
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2');
      audio.volume = 0.3;
      audio.play().catch(() => {});
    } catch (e) {}
    
    // Auto-hide after 6 seconds
    setTimeout(() => {
      setAttendanceNotification(null);
    }, 6000);
  };

  const saveUserName = async () => {
    if (!newUserName.trim() || !currentTag) return;

    try {
      await axios.post(`${API_BASE}/api/users`, {
        tagId: currentTag,
        name: newUserName.trim()
      });
      setNewUserName('');
      setCurrentTag(null);
      setShowNameDialog(false);
      fetchLogs(); // Refresh to show updated names
      setStatusMessage('✅ Name saved successfully!');
    } catch (error) {
      console.error('Failed to save user name:', error);
      setLastError('Failed to save user name');
    }
  };

  const clearLogs = async () => {
    if (!window.confirm('Clear all stored NFC logs?')) return;
    try {
      await axios.delete(`${API_BASE}/api/logs`);
      await fetchLogs();
    } catch (error) {
      console.error('Failed to clear logs', error);
      setLastError(error.message ?? 'Failed to clear logs');
    }
  };

  const submitManualEntry = async (e) => {
    e.preventDefault();
    if (!manualTagId.trim()) return;

    try {
      await axios.post(`${API_BASE}/api/logs`, {
        tagId: manualTagId.trim().toUpperCase().replace(/:/g, '').replace(/\s/g, ''),
        tech: 'Manual-Entry',
        deviceName: 'Dashboard',
        rawPayload: { source: 'manual', timestamp: new Date().toISOString() }
      });
      setManualTagId('');
      setShowManualEntry(false);
      fetchLogs();
      setStatusMessage('✅ Manual entry submitted!');
    } catch (error) {
      console.error('Failed to submit manual entry:', error);
      setLastError('Failed to submit manual entry');
    }
  };

  useEffect(() => {
    setNfcSupported('NDEFReader' in window);
    fetchLogs();
  }, []);

  useEffect(() => {
    if (pollInterval <= 0) return undefined;
    const timer = setInterval(fetchLogs, pollInterval);
    return () => clearInterval(timer);
  }, [pollInterval]);

  const startListening = async () => {
    if (!('NDEFReader' in window)) {
      setStatusMessage('Web NFC not supported in this browser');
      return;
    }

    try {
      setStatusMessage('Requesting NFC permission… tap an NFC tag');
      setIsScanning(true);
      setLastError('');

      // eslint-disable-next-line no-undef
      const reader = new NDEFReader();
      await reader.scan();
      console.log('NFC listening started');
      setStatusMessage('Listening… tap NFC tags');

      reader.addEventListener('readingerror', (event) => {
        console.error('NFC reading error', event);
        setStatusMessage('Error reading tag. Try tapping again.');
      });

      reader.addEventListener('reading', async (event) => {
        try {
          const decoder = new TextDecoder();
          const records = Array.from(event.message.records ?? []);
          const payload = records.map((record) => ({
            recordType: record.recordType,
            mediaType: record.mediaType,
            id: record.id,
            data: decoder.decode(record.data)
          }));

          const candidate = payload.find((entry) => entry.data);
          const tagId = candidate?.data?.trim() || event.serialNumber || 'UNKNOWN_TAG';

          setStatusMessage(`Detected tag: ${tagId}`);

          await axios.post(`${API_BASE}/api/logs`, {
            tagId,
            tech: event.message?.records?.[0]?.recordType ?? null,
            deviceName: navigator?.userAgent,
            rawPayload: payload
          });

          await fetchLogs();
        } catch (error) {
          console.error('Failed to store NFC read', error);
          setLastError(error.message ?? 'Failed to store NFC read');
          setStatusMessage('Failed to store NFC read; see logs.');
        }
      });
    } catch (error) {
      console.error('Failed to start NFC scan', error);
      setIsScanning(false);
      setStatusMessage('Unable to start NFC listening');
      setLastError(error.message ?? 'Failed to start NFC scan');
    }
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <h1>📋 NFC Attendance System</h1>
        <div className="status-block">
          <span className={`status-dot ${isScanning ? 'on' : 'off'}`}></span>
          <span>{statusMessage}</span>
        </div>
        <div className="controls">
          <button
            type="button"
            className="primary"
            onClick={startListening}
            disabled={isScanning}
          >
            {isScanning ? 'Listening for tags…' : 'Start NFC Listening'}
          </button>
          <button 
            type="button" 
            className="primary manual-btn"
            onClick={() => setShowManualEntry(!showManualEntry)}
          >
            {showManualEntry ? '❌ Cancel' : '✏️ Manual Entry'}
          </button>
          <button type="button" onClick={fetchLogs} className="ghost">
            Refresh Logs
          </button>
          <button type="button" onClick={clearLogs} className="ghost danger">
            Clear Logs
          </button>
        </div>
      </header>

      {attendanceNotification && (
        <div className="attendance-notification">
          <div className="notification-icon">
            <div className="checkmark-circle">
              <svg className="checkmark" viewBox="0 0 52 52">
                <circle className="checkmark-circle-bg" cx="26" cy="26" r="25" fill="none"/>
                <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
              </svg>
            </div>
          </div>
          <div className="notification-content">
            <h2>🎉 Attendance Marked!</h2>
            <div className="notification-details">
              <div className="detail-row">
                <span className="label">Name:</span>
                <span className="value user-name">{attendanceNotification.userName}</span>
              </div>
              <div className="detail-row">
                <span className="label">Tag ID:</span>
                <span className="value tag-highlight">{attendanceNotification.tagId}</span>
              </div>
              <div className="detail-row">
                <span className="label">Time:</span>
                <span className="value">{attendanceNotification.time}</span>
              </div>
              <div className="detail-row">
                <span className="label">Type:</span>
                <span className="value tech-badge">{attendanceNotification.tech}</span>
              </div>
            </div>
            <div className="success-message">✓ Attendance recorded successfully</div>
          </div>
        </div>
      )}

      {!nfcSupported && (
        <div className="alert warning">
          This device/browser does not support Web NFC. Use Chrome on Android 13+ with NFC hardware.
        </div>
      )}

      {lastError && (
        <div className="alert error">
          <strong>Error:</strong> {lastError}
        </div>
      )}

      {showNameDialog && (
        <div className="name-dialog-overlay" onClick={() => setShowNameDialog(false)}>
          <div className="name-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>👤 Assign Name to NFC Tag</h3>
            <p className="dialog-subtitle">This is a new NFC tag. Please enter the person's name:</p>
            <div className="dialog-tag-info">
              <span className="label">Tag ID:</span>
              <span className="tag-id">{currentTag}</span>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); saveUserName(); }} className="name-form">
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Enter name (e.g., John Doe)"
                className="name-input"
                autoFocus
                required
              />
              <div className="dialog-actions">
                <button type="button" onClick={() => setShowNameDialog(false)} className="ghost">
                  Skip
                </button>
                <button type="submit" className="primary">
                  ✅ Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showManualEntry && (
        <div className="manual-entry-card">
          <h3>✏️ Manual NFC Entry</h3>
          <div className="instruction">
            <p><strong>Step 1:</strong> Install & open <strong>NFC Tools</strong> app on your phone (Play Store opened)</p>
            <p><strong>Step 2:</strong> Tap the <strong>READ</strong> tab</p>
            <p><strong>Step 3:</strong> Hold your NFC card/tag to the back of your phone</p>
            <p><strong>Step 4:</strong> Copy the <strong>Serial Number</strong> or <strong>UID</strong> shown</p>
            <p><strong>Step 5:</strong> Paste it below and submit</p>
          </div>
          <form onSubmit={submitManualEntry} className="manual-form">
            <input
              type="text"
              value={manualTagId}
              onChange={(e) => setManualTagId(e.target.value)}
              placeholder="Paste Tag UID (e.g., 04A1B2C3D4E5F6 or 04:A1:B2:C3:D4:E5:F6)"
              className="manual-input"
              autoFocus
            />
            <button type="submit" className="primary submit-btn">
              ✅ Submit Attendance
            </button>
          </form>
        </div>
      )}

      <section className="polling">
        <label htmlFor="poll-interval">Auto-refresh</label>
        <select
          id="poll-interval"
          value={pollInterval}
          onChange={(e) => setPollInterval(Number(e.target.value))}
        >
          <option value={0}>Manual</option>
          <option value={5000}>Every 5 seconds</option>
          <option value={10000}>Every 10 seconds</option>
          <option value={30000}>Every 30 seconds</option>
        </select>
      </section>

      <main>
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-value">{logs.length}</div>
            <div className="stat-label">Total Entries</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{logs.filter(log => {
              const today = new Date().toDateString();
              return new Date(log.created_at).toDateString() === today;
            }).length}</div>
            <div className="stat-label">Today's Entries</div>
          </div>
        </div>

        <h2>📊 Attendance Log</h2>
        <table className="log-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Time</th>
              <th>Tag ID</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedLogs.length === 0 ? (
              <tr>
                <td colSpan="5" className="empty">No attendance records yet. Tap an NFC tag to log entry.</td>
              </tr>
            ) : (
              sortedLogs.map((log, index) => (
                <tr key={log.id} className="attendance-row">
                  <td>{sortedLogs.length - index}</td>
                  <td className="user-name-cell">
                    {log.user_name ? (
                      <span className="user-name-badge">{log.user_name}</span>
                    ) : (
                      <span className="unknown-user">Unknown</span>
                    )}
                  </td>
                  <td>{new Date(log.created_at).toLocaleString()}</td>
                  <td className="tag-id">
                    <span className="tag-badge">{log.tag_id}</span>
                  </td>
                  <td>
                    <span className="status-badge">✅ Present</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </main>
    </div>
  );
}
