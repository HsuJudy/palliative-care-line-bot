/**
 * Voice Input LIFF Application
 * Handles language selection, voice recording, and transcription
 * Integrates with FormoSpeech for Taiwanese/Hakka and OpenAI Whisper for Traditional Chinese
 */

// Application State
let appState = {
  liffId: null,
  userId: null,
  selectedLanguage: 'zh-TW',
  languageName: '繁體中文',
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
  appUrl: window.APP_URL || window.location.origin,
};

// Language mapping
const languageNames = {
  'nan': '台語',
  'hak': '客語',
  'zh-TW': '繁體中文',
};

// DOM Elements
const elements = {
  loadingScreen: document.getElementById('loadingScreen'),
  app: document.getElementById('app'),
  languageSelection: document.getElementById('languageSelection'),
  languageSelect: document.getElementById('languageSelect'),
  startRecordingBtn: document.getElementById('startRecordingBtn'),
  recordingScreen: document.getElementById('recordingScreen'),
  selectedLanguageName: document.getElementById('selectedLanguageName'),
  recordingStatus: document.getElementById('recordingStatus'),
  recordingTimer: document.getElementById('recordingTimer'),
  audioVisualizer: document.getElementById('audioVisualizer'),
  audioCanvas: document.getElementById('audioCanvas'),
  stopBtn: document.getElementById('stopBtn'),
  restartBtn: document.getElementById('restartBtn'),
  previewScreen: document.getElementById('previewScreen'),
  previewAudio: document.getElementById('previewAudio'),
  processingScreen: document.getElementById('processingScreen'),
  processingMessage: document.getElementById('processingMessage'),
  processingProgress: document.getElementById('processingProgress'),
  resultScreen: document.getElementById('resultScreen'),
  resultText: document.getElementById('resultText'),
  resultMeta: document.getElementById('resultMeta'),
  successScreen: document.getElementById('successScreen'),
  errorMessage: document.getElementById('errorMessage'),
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
        
        // Enable fullscreen mode if in LINE app
        if (window.liff.isInClient()) {
          window.liff.openWindow({
            url: window.location.href,
            external: false,
          });
        }
      }
    }
    
    // Setup language select change handler
    elements.languageSelect.addEventListener('change', (e) => {
      appState.selectedLanguage = e.target.value;
      appState.languageName = languageNames[e.target.value] || '繁體中文';
    });
    
    // Initialize language selection
    appState.selectedLanguage = elements.languageSelect.value;
    appState.languageName = languageNames[appState.selectedLanguage];
    
    hideLoading();
    showScreen('languageSelection');
    
  } catch (error) {
    console.error('Initialization error:', error);
    showError(`初始化失敗：${error.message || '未知錯誤'}`);
    hideLoading();
  }
}

/**
 * Show loading screen
 */
function showLoading() {
  elements.loadingScreen.style.display = 'flex';
  elements.app.style.display = 'none';
}

/**
 * Hide loading screen
 */
function hideLoading() {
  elements.loadingScreen.style.display = 'none';
  elements.app.style.display = 'block';
}

/**
 * Show specific screen
 */
function showScreen(screenId) {
  // Hide all screens
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  
  // Show target screen
  const targetScreen = document.getElementById(screenId);
  if (targetScreen) {
    targetScreen.classList.add('active');
  }
}

/**
 * Show error message
 */
function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorMessage.style.display = 'block';
  
  setTimeout(() => {
    elements.errorMessage.style.display = 'none';
  }, 5000);
}

/**
 * Go back to language selection
 */
function goBackToLanguage() {
  stopRecording();
  showScreen('languageSelection');
}

/**
 * Start recording
 */
async function startRecording() {
  try {
    // Request microphone access
    const stream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      }
    });
    
    appState.stream = stream;
    
    // Initialize audio context for visualization
    appState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    appState.analyser = appState.audioContext.createAnalyser();
    const source = appState.audioContext.createMediaStreamSource(stream);
    source.connect(appState.analyser);
    appState.analyser.fftSize = 256;
    
    // Start audio visualization
    startAudioVisualization();
    
    // Initialize MediaRecorder
    const options = {
      mimeType: 'audio/webm;codecs=opus',
    };
    
    // Fallback to other formats if webm is not supported
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        options.mimeType = 'audio/ogg;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options.mimeType = 'audio/mp4';
      } else {
        options.mimeType = 'audio/webm';
      }
    }
    
    appState.mediaRecorder = new MediaRecorder(stream, options);
    appState.recordedChunks = [];
    
    appState.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        appState.recordedChunks.push(event.data);
      }
    };
    
    appState.mediaRecorder.onstop = () => {
      appState.recordedBlob = new Blob(appState.recordedChunks, { 
        type: appState.mediaRecorder.mimeType 
      });
    };
    
    // Start recording
    appState.mediaRecorder.start();
    appState.isRecording = true;
    appState.startTime = Date.now();
    
    // Start timer
    startTimer();
    
    // Update UI
    elements.selectedLanguageName.textContent = `${appState.languageName} 語音錄製`;
    showScreen('recordingScreen');
    
  } catch (error) {
    console.error('Recording error:', error);
    showError(`無法開始錄音：${error.message || '請確認已授權麥克風權限'}`);
  }
}

/**
 * Stop recording
 */
function stopRecording() {
  if (appState.mediaRecorder && appState.isRecording) {
    appState.mediaRecorder.stop();
    appState.isRecording = false;
    stopTimer();
    
    // Stop audio stream
    if (appState.stream) {
      appState.stream.getTracks().forEach(track => track.stop());
    }
    
    // Stop audio visualization
    stopAudioVisualization();
    
    // Show preview
    if (appState.recordedBlob) {
      const audioUrl = URL.createObjectURL(appState.recordedBlob);
      elements.previewAudio.src = audioUrl;
      showScreen('previewScreen');
    }
  }
}

/**
 * Restart recording
 */
function restartRecording() {
  stopRecording();
  setTimeout(() => {
    startRecording();
  }, 500);
}

/**
 * Go back to recording
 */
function goBackToRecording() {
  showScreen('recordingScreen');
  if (!appState.isRecording) {
    startRecording();
  }
}

/**
 * Start timer
 */
function startTimer() {
  appState.timerInterval = setInterval(() => {
    if (appState.startTime) {
      const elapsed = Math.floor((Date.now() - appState.startTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      elements.recordingTimer.textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
  }, 1000);
}

/**
 * Stop timer
 */
function stopTimer() {
  if (appState.timerInterval) {
    clearInterval(appState.timerInterval);
    appState.timerInterval = null;
  }
}

/**
 * Start audio visualization
 */
function startAudioVisualization() {
  if (!appState.analyser || !elements.audioCanvas) return;
  
  const canvas = elements.audioCanvas;
  const ctx = canvas.getContext('2d');
  const bufferLength = appState.analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  
  // Set canvas size
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  
  function draw() {
    if (!appState.isRecording) return;
    
    requestAnimationFrame(draw);
    
    appState.analyser.getByteFrequencyData(dataArray);
    
    ctx.fillStyle = 'rgba(245, 245, 220, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      barHeight = (dataArray[i] / 255) * canvas.height;
      
      const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
      gradient.addColorStop(0, '#8B7D6B');
      gradient.addColorStop(1, '#E6F3FF');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
      
      x += barWidth + 1;
    }
  }
  
  draw();
}

/**
 * Stop audio visualization
 */
function stopAudioVisualization() {
  if (elements.audioCanvas) {
    const ctx = elements.audioCanvas.getContext('2d');
    ctx.clearRect(0, 0, elements.audioCanvas.width, elements.audioCanvas.height);
  }
}

/**
 * Upload recording
 */
async function uploadRecording() {
  if (!appState.recordedBlob) {
    showError('沒有錄音檔案可以上傳');
    return;
  }
  
  try {
    showScreen('processingScreen');
    updateProcessingProgress(0, '準備上傳錄音檔案...');
    
    // Create FormData
    const formData = new FormData();
    formData.append('audio', appState.recordedBlob, `recording_${Date.now()}.webm`);
    formData.append('language', appState.selectedLanguage);
    if (appState.userId) {
      formData.append('userId', appState.userId);
    }
    
    updateProcessingProgress(30, '正在上傳錄音檔案...');
    
    // Upload to API
    const response = await fetch(`${appState.appUrl}/api/speech/recognize`, {
      method: 'POST',
      body: formData,
    });
    
    updateProcessingProgress(60, '正在辨識語音...');
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `伺服器錯誤：${response.status}`);
    }
    
    const result = await response.json();
    
    updateProcessingProgress(100, '辨識完成！');
    
    // Store transcription result
    appState.transcriptionResult = result;
    
    // Show result
    showTranscriptionResult(result);
    
  } catch (error) {
    console.error('Upload error:', error);
    showError(`上傳失敗：${error.message || '請檢查網路連線'}`);
    showScreen('previewScreen');
  }
}

/**
 * Update processing progress
 */
function updateProcessingProgress(percent, message) {
  if (elements.processingProgress) {
    elements.processingProgress.style.width = `${percent}%`;
  }
  if (elements.processingMessage) {
    elements.processingMessage.textContent = message;
  }
}

/**
 * Show transcription result
 */
function showTranscriptionResult(result) {
  if (elements.resultText) {
    elements.resultText.textContent = result.transcription || result.raw || '無法辨識';
  }
  
  if (elements.resultMeta) {
    const confidence = Math.round((result.confidence || 0) * 100);
    const duration = result.durationSeconds || 0;
    const processingTime = result.processingTimeSeconds || 0;
    
    elements.resultMeta.innerHTML = `
      <div class="meta-item">
        <span class="meta-label">辨識準確度：</span>
        <span class="meta-value">${confidence}%</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">錄音長度：</span>
        <span class="meta-value">${duration} 秒</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">處理時間：</span>
        <span class="meta-value">${processingTime} 秒</span>
      </div>
    `;
  }
  
  showScreen('resultScreen');
}

/**
 * Confirm transcription and send to LINE Bot
 */
async function confirmTranscription() {
  if (!appState.transcriptionResult) {
    showError('沒有辨識結果可以發送');
    return;
  }
  
  try {
    // If in LIFF context, send message back to LINE Bot
    if (window.liff && window.liff.isLoggedIn()) {
      // Close LIFF window and send message via LINE Bot API
      // Note: This requires backend integration to send message to LINE Bot
      // For now, we'll just show success screen
      showScreen('successScreen');
    } else {
      // Not in LIFF context, just show success
      showScreen('successScreen');
    }
  } catch (error) {
    console.error('Confirm error:', error);
    showError(`發送失敗：${error.message || '未知錯誤'}`);
  }
}

/**
 * Reset app to initial state
 */
function resetApp() {
  // Clean up
  if (appState.stream) {
    appState.stream.getTracks().forEach(track => track.stop());
  }
  if (appState.audioContext) {
    appState.audioContext.close();
  }
  
  // Reset state
  appState.recordedChunks = [];
  appState.recordedBlob = null;
  appState.stream = null;
  appState.mediaRecorder = null;
  appState.isRecording = false;
  appState.transcriptionResult = null;
  stopTimer();
  
  // Reset UI
  elements.recordingTimer.textContent = '00:00';
  elements.previewAudio.src = '';
  elements.resultText.textContent = '';
  elements.resultMeta.innerHTML = '';
  
  // Show language selection
  showScreen('languageSelection');
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}



