/**
 * Speech Recording LIFF Application
 * Handles language selection, voice recording, and transcription
 */

// Application State
let appState = {
  liffId: null,
  userId: null,
  selectedLanguage: null,
  languageName: null,
  mediaRecorder: null,
  recordedChunks: [],
  recordedBlob: null,
  stream: null,
  audioContext: null,
  analyser: null,
  isRecording: false,
  startTime: null,
  timerInterval: null,
  transcriptionResult: null,
  isOnline: navigator.onLine,
};

// DOM Elements
const elements = {
  loadingScreen: document.getElementById('loadingScreen'),
  app: document.getElementById('app'),
  languageSelection: document.getElementById('languageSelection'),
  recordingScreen: document.getElementById('recordingScreen'),
  selectedLanguageName: document.getElementById('selectedLanguageName'),
  recordingStatus: document.getElementById('recordingStatus'),
  recordingTimer: document.getElementById('recordingTimer'),
  audioVisualizer: document.getElementById('audioVisualizer'),
  audioCanvas: document.getElementById('audioCanvas'),
  recordBtn: document.getElementById('recordBtn'),
  recordingControls: document.getElementById('recordingControls'),
  processingScreen: document.getElementById('processingScreen'),
  processingMessage: document.getElementById('processingMessage'),
  processingProgress: document.getElementById('processingProgress'),
  resultScreen: document.getElementById('resultScreen'),
  resultText: document.getElementById('resultText'),
  resultMeta: document.getElementById('resultMeta'),
  successScreen: document.getElementById('successScreen'),
  errorMessage: document.getElementById('errorMessage'),
  offlineIndicator: document.getElementById('offlineIndicator'),
};

// Language mapping
const languageNames = {
  'nan': '台語',
  'hak': '客語',
  'zh-TW': '繁體中文',
};

/**
 * Initialize the LIFF application
 */
async function initializeApp() {
  try {
    showLoading();
    
    // Initialize LIFF
    if (window.liff) {
      const urlParams = new URLSearchParams(window.location.search);
      appState.liffId = urlParams.get('liffId') || window.LIFF_ID;
      
      if (appState.liffId) {
        await window.liff.init({ liffId: appState.liffId });
        
        // Check if user is logged in
        if (!window.liff.isLoggedIn()) {
          window.liff.login();
          return;
        }
        
        // Get LINE user profile
        const profile = await window.liff.getProfile();
        appState.userId = profile.userId;
        
        // Enable fullscreen mode
        if (window.liff.isInClient()) {
          window.liff.openWindow({
            url: window.location.href,
            external: false,
          });
        }
      }
    }
    
    // Setup network status monitoring
    setupNetworkMonitoring();
    
    // Check for offline recordings
    await checkOfflineRecordings();
    
    hideLoading();
    showScreen('languageSelection');
    
  } catch (error) {
    console.error('Initialization error:', error);
    showError('初始化失敗：' + (error.message || '未知錯誤'));
    hideLoading();
  }
}

/**
 * Setup network status monitoring
 */
function setupNetworkMonitoring() {
  window.addEventListener('online', async () => {
    appState.isOnline = true;
    hideOfflineIndicator();
    
    // Try to upload offline recordings
    await uploadOfflineRecordings();
  });
  
  window.addEventListener('offline', () => {
    appState.isOnline = false;
    showOfflineIndicator();
  });
  
  // Initial check
  if (!appState.isOnline) {
    showOfflineIndicator();
  }
}

/**
 * Show offline indicator
 */
function showOfflineIndicator() {
  if (elements.offlineIndicator) {
    elements.offlineIndicator.style.display = 'block';
  }
}

/**
 * Hide offline indicator
 */
function hideOfflineIndicator() {
  if (elements.offlineIndicator) {
    elements.offlineIndicator.style.display = 'none';
  }
}

/**
 * Select language
 */
function selectLanguage(language) {
  appState.selectedLanguage = language;
  appState.languageName = languageNames[language] || language;
  elements.selectedLanguageName.textContent = `${appState.languageName}語音錄製`;
  showScreen('recordingScreen');
}

/**
 * Toggle recording (start/stop)
 */
async function toggleRecording() {
  if (!appState.isRecording) {
    await startRecording();
  } else {
    stopRecording();
  }
}

/**
 * Start recording
 */
async function startRecording() {
  try {
    // Request microphone permission
    const constraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    };
    
    appState.stream = await navigator.mediaDevices.getUserMedia(constraints);
    appState.recordedChunks = [];
    
    // Setup audio visualization
    setupAudioVisualization();
    
    // Setup MediaRecorder
    const options = {
      mimeType: 'audio/webm;codecs=opus',
    };
    
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      // Fallback
      options.mimeType = 'audio/webm';
    }
    
    appState.mediaRecorder = new MediaRecorder(appState.stream, options);
    
    appState.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        appState.recordedChunks.push(event.data);
      }
    };
    
    appState.mediaRecorder.onstop = () => {
      appState.recordedBlob = new Blob(appState.recordedChunks, {
        type: appState.mediaRecorder.mimeType,
      });
      
      // Stop all tracks
      appState.stream.getTracks().forEach(track => track.stop());
      
      // Process recording
      processRecording();
    };
    
    // Start recording
    appState.mediaRecorder.start(1000); // Collect data every second
    appState.isRecording = true;
    appState.startTime = Date.now();
    startTimer();
    
    // Update UI
    elements.recordingStatus.style.display = 'flex';
    elements.audioVisualizer.style.display = 'block';
    elements.recordingControls.style.display = 'flex';
    elements.recordBtn.classList.add('recording');
    elements.recordBtn.querySelector('.record-label').textContent = '錄音中...';
    
  } catch (error) {
    console.error('Recording error:', error);
    showError('錄製失敗：' + (error.message || '無法取得麥克風權限'));
  }
}

/**
 * Setup audio visualization
 */
function setupAudioVisualization() {
  try {
    appState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    appState.analyser = appState.audioContext.createAnalyser();
    const source = appState.audioContext.createMediaStreamSource(appState.stream);
    
    source.connect(appState.analyser);
    appState.analyser.fftSize = 256;
    
    drawAudioVisualization();
  } catch (error) {
    console.error('Audio visualization error:', error);
  }
}

/**
 * Draw audio visualization
 */
function drawAudioVisualization() {
  if (!appState.analyser || !appState.isRecording) return;
  
  const canvas = elements.audioCanvas;
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.offsetWidth;
  const height = canvas.height = canvas.offsetHeight;
  
  const bufferLength = appState.analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  
  function draw() {
    if (!appState.isRecording) return;
    
    requestAnimationFrame(draw);
    appState.analyser.getByteFrequencyData(dataArray);
    
    ctx.fillStyle = '#F5F5DC';
    ctx.fillRect(0, 0, width, height);
    
    const barWidth = (width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      barHeight = (dataArray[i] / 255) * height;
      
      ctx.fillStyle = `rgb(139, 125, 107)`;
      ctx.fillRect(x, height - barHeight, barWidth, barHeight);
      
      x += barWidth + 1;
    }
  }
  
  draw();
}

/**
 * Stop recording
 */
function stopRecording() {
  if (!appState.isRecording) return;
  
  appState.mediaRecorder.stop();
  appState.isRecording = false;
  clearInterval(appState.timerInterval);
  
  // Stop visualization
  if (appState.analyser) {
    appState.analyser = null;
  }
  if (appState.audioContext) {
    appState.audioContext.close();
    appState.audioContext = null;
  }
  
  // Update UI
  elements.recordBtn.classList.remove('recording');
  elements.recordBtn.querySelector('.record-label').textContent = '開始錄音';
}

/**
 * Restart recording
 */
function restartRecording() {
  if (confirm('確定要重新錄製嗎？目前的錄製內容將被刪除。')) {
    // Stop current recording
    if (appState.mediaRecorder && appState.isRecording) {
      appState.mediaRecorder.stop();
    }
    
    // Stop all tracks
    if (appState.stream) {
      appState.stream.getTracks().forEach(track => track.stop());
    }
    
    // Reset state
    appState.recordedChunks = [];
    appState.recordedBlob = null;
    appState.isRecording = false;
    appState.startTime = null;
    clearInterval(appState.timerInterval);
    elements.recordingTimer.textContent = '00:00';
    elements.recordingStatus.style.display = 'none';
    elements.audioVisualizer.style.display = 'none';
    elements.recordingControls.style.display = 'none';
  }
}

/**
 * Process recording (transcribe)
 */
async function processRecording() {
  if (!appState.recordedBlob) return;
  
  try {
    showScreen('processingScreen');
    updateProcessingProgress(0);
    
    // Check if online
    if (!appState.isOnline) {
      // Save to IndexedDB for offline upload
      await saveOfflineRecording();
      showError('已儲存至離線錄音，將在網路恢復後自動上傳', 'info');
      showScreen('recordingScreen');
      return;
    }
    
    // Upload and transcribe
    updateProcessingMessage('正在上傳語音檔案...');
    updateProcessingProgress(30);
    
    const formData = new FormData();
    formData.append('audio', appState.recordedBlob, `recording_${Date.now()}.webm`);
    formData.append('language', appState.selectedLanguage);
    if (appState.userId) {
      formData.append('userId', appState.userId);
    }
    
    updateProcessingMessage('正在辨識語音...');
    updateProcessingProgress(60);
    
    const appUrl = window.APP_URL || '';
    const response = await fetch(`${appUrl}/api/speech/recognize`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || '語音辨識失敗');
    }
    
    updateProcessingProgress(90);
    
    const result = await response.json();
    
    if (result.status !== 'success') {
      throw new Error(result.message || '語音辨識失敗');
    }
    
    appState.transcriptionResult = result;
    
    updateProcessingProgress(100);
    updateProcessingMessage('辨識完成');
    
    // Show result after a short delay
    setTimeout(() => {
      showTranscriptionResult(result);
    }, 500);
    
  } catch (error) {
    console.error('Processing error:', error);
    
    // If offline, save to IndexedDB
    if (!appState.isOnline) {
      await saveOfflineRecording();
      showError('已儲存至離線錄音，將在網路恢復後自動上傳', 'info');
    } else {
      showError('語音辨識失敗：' + (error.message || '未知錯誤'));
    }
    
    showScreen('recordingScreen');
  }
}

/**
 * Show transcription result
 */
function showTranscriptionResult(result) {
  elements.resultText.textContent = result.transcription || result.raw || '無辨識結果';
  
  // Show metadata
  const confidence = Math.round((result.confidence || 0) * 100);
  const duration = result.durationSeconds || 0;
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60);
  
  elements.resultMeta.innerHTML = `
    <div class="meta-item">
      <span class="meta-label">準確度：</span>
      <span class="meta-value">${confidence}%</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">錄音長度：</span>
      <span class="meta-value">${minutes}:${String(seconds).padStart(2, '0')}</span>
    </div>
  `;
  
  showScreen('resultScreen');
}

/**
 * Confirm and send transcription
 */
async function confirmTranscription() {
  try {
    if (!appState.transcriptionResult) {
      showError('沒有辨識結果可以發送');
      return;
    }
    
    const transcription = appState.transcriptionResult.transcription || appState.transcriptionResult.raw;
    
    // Send to LINE Bot via LIFF
    if (window.liff && window.liff.isInClient()) {
      try {
        // 檢查是否有 sendMessages 權限（符合 LINE API 文件要求）
        const context = window.liff.getContext();
        const hasPermission = context?.scope?.includes('chat_message.write');
        
        if (!hasPermission) {
          showError('需要授權才能發送訊息。請在 LINE Developers Console 中為此 LIFF App 啟用 chat_message.write scope。', 'error');
          // 即使沒有權限，也顯示成功畫面（用戶可以複製文字）
          showScreen('successScreen');
          return;
        }
        
        // 檢查 API 是否可用（符合 LINE API 文件要求）
        if (!window.liff.isApiAvailable('sendMessages')) {
          showError('目前無法發送訊息，請稍後再試。', 'error');
          showScreen('successScreen');
          return;
        }
        
        // Send message back to LINE
        await window.liff.sendMessages([{
          type: 'text',
          text: transcription,
        }]);
        
        // Close LIFF window after a short delay（符合 LINE API 文件：只在 isInClient() 時使用）
        setTimeout(() => {
          if (window.liff && window.liff.isInClient()) {
            try {
              window.liff.closeWindow();
            } catch (closeError) {
              // closeWindow 在外部瀏覽器可能失敗，忽略錯誤
              console.warn('closeWindow failed (may be external browser):', closeError);
            }
          }
        }, 1000);
        
        showScreen('successScreen');
      } catch (error) {
        console.error('Send message error:', error);
        
        // 處理特定錯誤（符合 LINE API 文件）
        if (error.code === 'FORBIDDEN' || error.message?.includes('permission') || error.message?.includes('403')) {
          showError('發送訊息需要授權。請確認 LIFF App 已啟用 chat_message.write scope。', 'error');
        } else if (error.message?.includes('reload') || error.message?.includes('recently used')) {
          showError('請重新開啟語音輸入功能（從聊天室中的按鈕開啟）。', 'error');
        } else {
          showError('發送失敗：' + (error.message || '未知錯誤'), 'error');
        }
        
        // 即使發送失敗，也顯示成功畫面（用戶可以複製文字）
        showScreen('successScreen');
      }
    } else {
      // Fallback: show success message (外部瀏覽器或非 LINE 環境)
      showScreen('successScreen');
    }
    
  } catch (error) {
    console.error('Send transcription error:', error);
    showError('發送失敗：' + (error.message || '未知錯誤'), 'error');
    showScreen('successScreen');
  }
}

/**
 * Save offline recording to IndexedDB
 */
async function saveOfflineRecording() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SpeechRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['recordings'], 'readwrite');
      const store = transaction.objectStore('recordings');
      
      const recording = {
        id: 'recording_' + Date.now(),
        userId: appState.userId,
        language: appState.selectedLanguage,
        blob: appState.recordedBlob,
        metadata: {
          duration: getRecordingDuration(),
          fileSize: appState.recordedBlob.size,
          mimeType: appState.recordedBlob.type,
        },
        savedAt: new Date().toISOString(),
      };
      
      const saveRequest = store.put(recording);
      saveRequest.onsuccess = () => resolve();
      saveRequest.onerror = () => reject(saveRequest.error);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('recordings')) {
        db.createObjectStore('recordings', { keyPath: 'id' });
      }
    };
  });
}

/**
 * Check for offline recordings and upload them
 */
async function checkOfflineRecordings() {
  if (!appState.isOnline) return;
  
  try {
    const recordings = await getOfflineRecordings();
    if (recordings.length > 0) {
      await uploadOfflineRecordings();
    }
  } catch (error) {
    console.error('Check offline recordings error:', error);
  }
}

/**
 * Get offline recordings from IndexedDB
 */
function getOfflineRecordings() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SpeechRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['recordings'], 'readonly');
      const store = transaction.objectStore('recordings');
      const getAllRequest = store.getAll();
      
      getAllRequest.onsuccess = () => resolve(getAllRequest.result || []);
      getAllRequest.onerror = () => reject(getAllRequest.error);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('recordings')) {
        db.createObjectStore('recordings', { keyPath: 'id' });
      }
    };
  });
}

/**
 * Upload offline recordings
 */
async function uploadOfflineRecordings() {
  try {
    const recordings = await getOfflineRecordings();
    if (recordings.length === 0) return;
    
    const appUrl = window.APP_URL || '';
    
    for (const recording of recordings) {
      try {
        const formData = new FormData();
        formData.append('audio', recording.blob, `recording_${recording.id}.webm`);
        formData.append('language', recording.language);
        if (recording.userId) {
          formData.append('userId', recording.userId);
        }
        
        const response = await fetch(`${appUrl}/api/speech/recognize`, {
          method: 'POST',
          body: formData,
        });
        
        if (response.ok) {
          // Remove from IndexedDB after successful upload
          await deleteOfflineRecording(recording.id);
        }
      } catch (error) {
        console.error('Upload offline recording error:', error);
        // Continue with next recording
      }
    }
  } catch (error) {
    console.error('Upload offline recordings error:', error);
  }
}

/**
 * Delete offline recording from IndexedDB
 */
function deleteOfflineRecording(id) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SpeechRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['recordings'], 'readwrite');
      const store = transaction.objectStore('recordings');
      const deleteRequest = store.delete(id);
      
      deleteRequest.onsuccess = () => resolve();
      deleteRequest.onerror = () => reject(deleteRequest.error);
    };
  });
}

/**
 * Start recording timer
 */
function startTimer() {
  clearInterval(appState.timerInterval);
  
  appState.timerInterval = setInterval(() => {
    if (!appState.isRecording) return;
    
    const elapsed = Date.now() - appState.startTime;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    
    elements.recordingTimer.textContent = 
      `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, 1000);
}

/**
 * Get recording duration in seconds
 */
function getRecordingDuration() {
  if (!appState.startTime) return 0;
  return Math.floor((Date.now() - appState.startTime) / 1000);
}

/**
 * Update processing message
 */
function updateProcessingMessage(message) {
  if (elements.processingMessage) {
    elements.processingMessage.textContent = message;
  }
}

/**
 * Update processing progress
 */
function updateProcessingProgress(percent) {
  if (elements.processingProgress) {
    elements.processingProgress.style.width = percent + '%';
  }
}

/**
 * Show screen
 */
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  
  const screen = document.getElementById(screenId);
  if (screen) {
    screen.classList.add('active');
  }
}

/**
 * Go back to language selection
 */
function goBackToLanguage() {
  // Stop any active recording
  if (appState.isRecording) {
    stopRecording();
  }
  
  // Reset state
  appState.recordedChunks = [];
  appState.recordedBlob = null;
  appState.transcriptionResult = null;
  
  showScreen('languageSelection');
}

/**
 * Go back to recording
 */
function goBackToRecording() {
  appState.transcriptionResult = null;
  showScreen('recordingScreen');
}

/**
 * Reset application
 */
function resetApp() {
  // Clear state
  appState.selectedLanguage = null;
  appState.recordedChunks = [];
  appState.recordedBlob = null;
  appState.transcriptionResult = null;
  appState.isRecording = false;
  appState.startTime = null;
  clearInterval(appState.timerInterval);
  
  // Stop any active streams
  if (appState.stream) {
    appState.stream.getTracks().forEach(track => track.stop());
  }
  
  // Reset UI
  elements.recordingTimer.textContent = '00:00';
  elements.recordingStatus.style.display = 'none';
  elements.audioVisualizer.style.display = 'none';
  elements.recordingControls.style.display = 'none';
  
  showScreen('languageSelection');
}

/**
 * Show loading
 */
function showLoading() {
  elements.loadingScreen.classList.remove('hidden');
  elements.app.style.display = 'none';
}

/**
 * Hide loading
 */
function hideLoading() {
  elements.loadingScreen.classList.add('hidden');
  elements.app.style.display = 'block';
}

/**
 * Show error message
 */
function showError(message, type = 'error') {
  elements.errorMessage.textContent = message;
  elements.errorMessage.style.background = type === 'success' 
    ? '#4CAF50' 
    : type === 'info' 
    ? '#2196F3' 
    : '#F44336';
  elements.errorMessage.style.display = 'block';
  
  setTimeout(() => {
    elements.errorMessage.style.display = 'none';
  }, type === 'info' ? 3000 : 5000);
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

// Make functions available globally for onclick handlers
window.selectLanguage = selectLanguage;
window.toggleRecording = toggleRecording;
window.stopRecording = stopRecording;
window.restartRecording = restartRecording;
window.confirmTranscription = confirmTranscription;
window.goBackToLanguage = goBackToLanguage;
window.goBackToRecording = goBackToRecording;
window.resetApp = resetApp;

