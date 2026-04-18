/**
 * Legacy Recording LIFF Application
 * Handles theme selection, multi-modal recording, and draft management
 */

// Application State
let appState = {
  liffId: null,
  userId: null,
  selectedTheme: null,
  recordingMode: null, // 'audio' or 'video'
  mediaRecorder: null,
  recordedChunks: [],
  recordedBlob: null,
  stream: null,
  audioContext: null,
  analyser: null,
  isRecording: false,
  isPaused: false,
  startTime: null,
  pausedDuration: 0,
  timerInterval: null,
  themes: [],
};

// DOM Elements - will be initialized when DOM is ready
let elements = {};

/**
 * Initialize DOM elements
 */
function initializeElements() {
  elements = {
    loadingScreen: document.getElementById('loadingScreen'),
    app: document.getElementById('app'),
    themeSelection: document.getElementById('themeSelection'),
    themeGrid: document.getElementById('themeGrid'),
    modeSelection: document.getElementById('modeSelection'),
    selectedThemeName: document.getElementById('selectedThemeName'),
    guideScreen: document.getElementById('guideScreen'),
    guideThemeName: document.getElementById('guideThemeName'),
    guideQuestions: document.getElementById('guideQuestions'),
    recordingScreen: document.getElementById('recordingScreen'),
    recordingTimer: document.getElementById('recordingTimer'),
    videoPreview: document.getElementById('videoPreview'),
    audioPreview: document.getElementById('audioPreview'),
    audioVisualizer: document.getElementById('audioVisualizer'),
    audioCanvas: document.getElementById('audioCanvas'),
    pauseBtn: document.getElementById('pauseBtn'),
    stopBtn: document.getElementById('stopBtn'),
    previewScreen: document.getElementById('previewScreen'),
    previewVideo: document.getElementById('previewVideo'),
    previewAudio: document.getElementById('previewAudio'),
    successScreen: document.getElementById('successScreen'),
    processingStatusScreen: document.getElementById('processingStatusScreen'),
    processingMessage: document.getElementById('processingMessage'),
    processingProgress: document.getElementById('processingProgress'),
    errorMessage: document.getElementById('errorMessage'),
  };
}

/**
 * Initialize the LIFF application
 */
async function initializeApp() {
  try {
    // Initialize DOM elements first
    initializeElements();
    
    showLoading();
    
    // Initialize LIFF
    if (window.liff) {
      const urlParams = new URLSearchParams(window.location.search);
      appState.liffId = urlParams.get('liffId') || window.LIFF_ID;
      
      if (appState.liffId) {
        try {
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
        } catch (liffError) {
          console.warn('LIFF initialization error (continuing without LIFF):', liffError);
          // Continue without LIFF - allow local testing
          appState.userId = 'local_user_' + Date.now();
        }
      } else {
        console.warn('No LIFF ID provided, continuing in local mode');
        appState.userId = 'local_user_' + Date.now();
      }
    } else {
      console.warn('LIFF SDK not loaded, continuing in local mode');
      appState.userId = 'local_user_' + Date.now();
    }
    
    // Load themes
    await loadThemes();
    
    // Check for saved drafts
    await loadDraft();
    
    hideLoading();
    showScreen('themeSelection');
    
  } catch (error) {
    console.error('Initialization error:', error);
    showError('初始化失敗：' + (error.message || '未知錯誤'));
    hideLoading();
    // Still show the app even if initialization fails
    showScreen('themeSelection');
  }
}

/**
 * Load themes from server
 */
async function loadThemes() {
  try {
    const response = await fetch('/api/legacy/themes');
    const data = await response.json();
    appState.themes = data.themes || [];
    renderThemes();
  } catch (error) {
    console.error('Error loading themes:', error);
    // Fallback to default themes
    appState.themes = getDefaultThemes();
    renderThemes();
  }
}

/**
 * Get default themes (fallback)
 */
function getDefaultThemes() {
  return [
    {
      id: 'gratitude',
      name: '感念篇',
      description: '表達對家人的感謝與愛',
      guideQuestions: [
        '你最想感謝誰？為什麼？',
        '你想對家人說什麼話？',
        '有什麼話是你一直想說但還沒說的？',
      ],
      color: '#F5F5DC',
      icon: '💝',
    },
    {
      id: 'reminder',
      name: '叮嚀篇',
      description: '給家人最後的叮嚀與祝福',
      guideQuestions: [
        '有什麼重要的事情想提醒家人？',
        '你想給家人什麼建議或祝福？',
        '有什麼話是你在乎的人一定要知道的？',
      ],
      color: '#E6F3FF',
      icon: '🕊️',
    },
    {
      id: 'memory',
      name: '回憶篇',
      description: '分享美好的回憶與故事',
      guideQuestions: [
        '你最想分享的美好回憶是什麼？',
        '有什麼特別的故事想告訴家人？',
        '你最懷念的時光是什麼時候？',
      ],
      color: '#F5F5DC',
      icon: '📸',
    },
  ];
}

/**
 * Render theme selection cards
 */
function renderThemes() {
  elements.themeGrid.innerHTML = '';
  
  appState.themes.forEach(theme => {
    const card = document.createElement('div');
    card.className = 'theme-card';
    card.style.borderColor = theme.color;
    card.onclick = () => selectTheme(theme);
    
    card.innerHTML = `
      <div class="theme-icon">${theme.icon || '💬'}</div>
      <div class="theme-title">${theme.name}</div>
      <div class="theme-description">${theme.description}</div>
      <div class="theme-color-indicator" style="background: ${theme.color}"></div>
    `;
    
    elements.themeGrid.appendChild(card);
  });
}

/**
 * Select a theme
 */
function selectTheme(theme) {
  appState.selectedTheme = theme;
  elements.selectedThemeName.textContent = theme.name;
  showScreen('modeSelection');
}

/**
 * Select recording mode
 */
function selectMode(mode) {
  appState.recordingMode = mode;
  elements.guideThemeName.textContent = appState.selectedTheme.name;
  
  // Render guide questions
  renderGuideQuestions();
  
  showScreen('guideScreen');
}

/**
 * Render guide questions
 */
function renderGuideQuestions() {
  elements.guideQuestions.innerHTML = '';
  
  appState.selectedTheme.guideQuestions.forEach(question => {
    const item = document.createElement('div');
    item.className = 'guide-question-item';
    item.textContent = question;
    elements.guideQuestions.appendChild(item);
  });
}

/**
 * Start recording
 */
async function startRecording() {
  try {
    showScreen('recordingScreen');
    
    const constraints = {
      audio: true,
      video: appState.recordingMode === 'video',
    };
    
    appState.stream = await navigator.mediaDevices.getUserMedia(constraints);
    appState.recordedChunks = [];
    
    if (appState.recordingMode === 'video') {
      elements.videoPreview.srcObject = appState.stream;
      elements.videoPreview.style.display = 'block';
      await elements.videoPreview.play();
    } else {
      // Audio visualization
      setupAudioVisualization();
    }
    
    // Setup MediaRecorder
    const options = {
      mimeType: appState.recordingMode === 'video' 
        ? 'video/webm;codecs=vp8,opus' 
        : 'audio/webm;codecs=opus',
    };
    
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      // Fallback
      options.mimeType = appState.recordingMode === 'video' 
        ? 'video/webm' 
        : 'audio/webm';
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
      
      // Show preview
      showPreview();
    };
    
    // Start recording
    appState.mediaRecorder.start(1000); // Collect data every second
    appState.isRecording = true;
    appState.startTime = Date.now() - appState.pausedDuration;
    appState.pausedDuration = 0;
    startTimer();
    
    // Update button states
    elements.pauseBtn.disabled = false;
    elements.stopBtn.disabled = false;
    
  } catch (error) {
    console.error('Recording error:', error);
    showError('錄製失敗：' + (error.message || '無法取得媒體權限'));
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
    
    elements.audioVisualizer.style.display = 'block';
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
    if (!appState.isRecording || appState.isPaused) return;
    
    requestAnimationFrame(draw);
    appState.analyser.getByteFrequencyData(dataArray);
    
    ctx.fillStyle = '#1a1a1a';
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
 * Pause recording
 */
function pauseRecording() {
  if (!appState.isRecording || appState.isPaused) return;
  
  appState.mediaRecorder.pause();
  appState.isPaused = true;
  appState.pausedDuration += Date.now() - appState.startTime;
  clearInterval(appState.timerInterval);
  
  // Stop tracks temporarily
  appState.stream.getTracks().forEach(track => track.stop());
  
  elements.pauseBtn.textContent = '▶️ 繼續';
  elements.pauseBtn.onclick = resumeRecording;
}

/**
 * Resume recording
 */
async function resumeRecording() {
  if (!appState.isRecording || !appState.isPaused) return;
  
  try {
    const constraints = {
      audio: true,
      video: appState.recordingMode === 'video',
    };
    
    appState.stream = await navigator.mediaDevices.getUserMedia(constraints);
    
    if (appState.recordingMode === 'video') {
      elements.videoPreview.srcObject = appState.stream;
      await elements.videoPreview.play();
    } else {
      setupAudioVisualization();
    }
    
    // Recreate MediaRecorder with new stream
    const options = {
      mimeType: appState.recordingMode === 'video' 
        ? 'video/webm;codecs=vp8,opus' 
        : 'audio/webm;codecs=opus',
    };
    
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      options.mimeType = appState.recordingMode === 'video' 
        ? 'video/webm' 
        : 'audio/webm';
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
      appState.stream.getTracks().forEach(track => track.stop());
      showPreview();
    };
    
    appState.mediaRecorder.start(1000);
    appState.isPaused = false;
    appState.startTime = Date.now() - appState.pausedDuration;
    startTimer();
    
    elements.pauseBtn.textContent = '⏸️ 暫停';
    elements.pauseBtn.onclick = pauseRecording;
    
  } catch (error) {
    console.error('Resume recording error:', error);
    showError('繼續錄製失敗：' + (error.message || '未知錯誤'));
  }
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
    appState.isPaused = false;
    appState.startTime = null;
    appState.pausedDuration = 0;
    clearInterval(appState.timerInterval);
    elements.recordingTimer.textContent = '00:00';
    
    // Go back to recording
    startRecording();
  }
}

/**
 * Show preview
 */
function showPreview() {
  if (!appState.recordedBlob) return;
  
  const url = URL.createObjectURL(appState.recordedBlob);
  
  if (appState.recordingMode === 'video') {
    elements.previewVideo.src = url;
    elements.previewVideo.style.display = 'block';
    elements.previewAudio.style.display = 'none';
  } else {
    elements.previewAudio.src = url;
    elements.previewAudio.style.display = 'block';
    elements.previewVideo.style.display = 'none';
  }
  
  // 顯示處理選項（僅 audio 模式）
  const processingOptions = document.getElementById('audioProcessingOptions');
  if (processingOptions) {
    processingOptions.style.display = appState.recordingMode === 'audio' ? 'block' : 'none';
  }
  
  showScreen('previewScreen');
}

/**
 * Save draft to LocalStorage/IndexedDB
 */
async function saveDraft() {
  try {
    if (!appState.recordedBlob) {
      showError('沒有錄製內容可以儲存');
      return;
    }
    
    const draft = {
      id: 'draft_' + Date.now(),
      userId: appState.userId,
      theme: appState.selectedTheme.id,
      recordingMode: appState.recordingMode,
      blob: appState.recordedBlob,
      metadata: {
        duration: getRecordingDuration(),
        fileSize: appState.recordedBlob.size,
        mimeType: appState.recordedBlob.type,
      },
      savedAt: new Date().toISOString(),
    };
    
    // Save to IndexedDB
    await saveToIndexedDB(draft);
    
    // Also save metadata to LocalStorage
    const draftMetadata = {
      id: draft.id,
      userId: draft.userId,
      theme: draft.theme,
      recordingMode: draft.recordingMode,
      metadata: draft.metadata,
      savedAt: draft.savedAt,
    };
    
    localStorage.setItem('legacy_recording_draft', JSON.stringify(draftMetadata));
    
    showError('草稿已儲存', 'success');
    
    // Optionally upload draft to server
    try {
      await uploadDraftToServer(draftMetadata);
    } catch (error) {
      console.error('Draft upload error (non-critical):', error);
    }
    
  } catch (error) {
    console.error('Save draft error:', error);
    showError('儲存草稿失敗：' + (error.message || '未知錯誤'));
  }
}

/**
 * Save to IndexedDB
 */
function saveToIndexedDB(draft) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LegacyRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['drafts'], 'readwrite');
      const store = transaction.objectStore('drafts');
      
      const saveRequest = store.put(draft);
      saveRequest.onsuccess = () => resolve();
      saveRequest.onerror = () => reject(saveRequest.error);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('drafts')) {
        db.createObjectStore('drafts', { keyPath: 'id' });
      }
    };
  });
}

/**
 * Load draft from IndexedDB/LocalStorage
 */
async function loadDraft() {
  try {
    const draftMetadataStr = localStorage.getItem('legacy_recording_draft');
    if (!draftMetadataStr) return;
    
    const draftMetadata = JSON.parse(draftMetadataStr);
    
    // Load blob from IndexedDB
    const draft = await loadFromIndexedDB(draftMetadata.id);
    if (draft) {
      // Restore state
      appState.selectedTheme = appState.themes.find(t => t.id === draft.theme);
      appState.recordingMode = draft.recordingMode;
      appState.recordedBlob = draft.blob;
      
      // Show preview
      showPreview();
    }
  } catch (error) {
    console.error('Load draft error:', error);
  }
}

/**
 * Load from IndexedDB
 */
function loadFromIndexedDB(id) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LegacyRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['drafts'], 'readonly');
      const store = transaction.objectStore('drafts');
      const getRequest = store.get(id);
      
      getRequest.onsuccess = () => resolve(getRequest.result);
      getRequest.onerror = () => reject(getRequest.error);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('drafts')) {
        db.createObjectStore('drafts', { keyPath: 'id' });
      }
    };
  });
}

/**
 * Upload recording to server
 */
async function uploadRecording() {
  try {
    if (!appState.recordedBlob) {
      showError('沒有錄製內容可以上傳');
      return;
    }
    
    // 取得處理選項（僅 audio 模式）
    const processingOptions = appState.recordingMode === 'audio' ? {
      enableDenoising: document.getElementById('enableDenoising')?.checked ?? true,
      enableEnhancement: document.getElementById('enableEnhancement')?.checked ?? true,
      qualityLevel: document.getElementById('qualityLevel')?.value || 'medium',
    } : {
      enableDenoising: false,
      enableEnhancement: false,
      qualityLevel: 'medium',
    };
    
    // 如果是 audio 模式且啟用處理，顯示處理狀態畫面
    const shouldShowProcessing = appState.recordingMode === 'audio' && 
                                  (processingOptions.enableDenoising || processingOptions.enableEnhancement);
    
    if (shouldShowProcessing) {
      showScreen('processingStatusScreen');
      // 重置進度條
      if (elements.processingProgress) {
        elements.processingProgress.style.width = '0%';
      }
      if (elements.processingMessage) {
        elements.processingMessage.textContent = '正在上傳並處理音訊...';
      }
    } else {
      showError('正在上傳...', 'info');
    }
    
    const formData = new FormData();
    formData.append('file', appState.recordedBlob, `recording_${Date.now()}.webm`);
    formData.append('userId', appState.userId);
    formData.append('theme', appState.selectedTheme.id);
    formData.append('recordingMode', appState.recordingMode);
    formData.append('enableDenoising', processingOptions.enableDenoising);
    formData.append('enableEnhancement', processingOptions.enableEnhancement);
    formData.append('qualityLevel', processingOptions.qualityLevel);
    
    const response = await fetch('/api/legacy/upload', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('上傳失敗');
    }
    
    const result = await response.json();
    
    // 如果處理是同步完成的，顯示結果
    if (result.status === 'success') {
      if (shouldShowProcessing && result.processingApplied) {
        // 顯示處理完成結果
        showProcessingComplete(result);
      } else {
        // 非 audio 模式或未啟用處理，直接顯示成功
        showScreen('successScreen');
      }
    }
    
    // 如果處理是非同步的，開始輪詢狀態
    if (shouldShowProcessing && result.recordingId) {
      // 如果後端支援非同步處理，開始輪詢
      // 注意：目前後端是同步處理，但如果未來改為非同步，可以這樣實作
      // pollProcessingStatus(result.recordingId);
    }
    
    // Clear draft
    localStorage.removeItem('legacy_recording_draft');
    await clearIndexedDBDraft();
    
  } catch (error) {
    console.error('Upload error:', error);
    stopProcessingStatusPolling();
    showError('上傳失敗：' + (error.message || '未知錯誤'));
    if (appState.recordingMode === 'audio') {
      showScreen('previewScreen');
    }
  }
}

/**
 * Upload draft to server
 */
async function uploadDraftToServer(draftMetadata) {
  // This is a non-critical operation, can fail silently
  try {
    await fetch('/api/legacy/draft/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(draftMetadata),
    });
  } catch (error) {
    // Fail silently - draft is saved locally
    console.error('Draft upload error:', error);
  }
}

/**
 * Clear IndexedDB draft
 */
function clearIndexedDBDraft() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LegacyRecordingDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['drafts'], 'readwrite');
      const store = transaction.objectStore('drafts');
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => resolve();
      clearRequest.onerror = () => reject(clearRequest.error);
    };
  });
}

/**
 * Start recording timer
 */
function startTimer() {
  clearInterval(appState.timerInterval);
  
  appState.timerInterval = setInterval(() => {
    if (!appState.isRecording || appState.isPaused) return;
    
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
 * Go back to theme selection
 */
function goBackToTheme() {
  showScreen('themeSelection');
}

/**
 * Go back to mode selection
 */
function goBackToMode() {
  showScreen('modeSelection');
}

/**
 * Go back to recording
 */
function goBackToRecording() {
  // Reset and restart recording
  restartRecording();
}

/**
 * Reset application
 */
function resetApp() {
  // Clear state
  appState.selectedTheme = null;
  appState.recordingMode = null;
  appState.recordedChunks = [];
  appState.recordedBlob = null;
  appState.isRecording = false;
  appState.isPaused = false;
  appState.startTime = null;
  appState.pausedDuration = 0;
  
  // Stop any active streams
  if (appState.stream) {
    appState.stream.getTracks().forEach(track => track.stop());
  }
  
  // Reset UI
  elements.recordingTimer.textContent = '00:00';
  elements.videoPreview.srcObject = null;
  elements.previewVideo.src = '';
  elements.previewAudio.src = '';
  
  showScreen('themeSelection');
}

/**
 * Show loading
 */
function showLoading() {
  if (elements.loadingScreen) {
    elements.loadingScreen.style.display = 'flex';
  }
  if (elements.app) {
    elements.app.style.display = 'none';
  }
}

/**
 * Hide loading
 */
function hideLoading() {
  if (elements.loadingScreen) {
    elements.loadingScreen.style.display = 'none';
  }
  if (elements.app) {
    elements.app.style.display = 'block';
  }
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
  document.addEventListener('DOMContentLoaded', () => {
    // Make functions available globally for onclick handlers
    window.selectTheme = selectTheme;
    window.selectMode = selectMode;
    window.startRecording = startRecording;
    window.pauseRecording = pauseRecording;
    window.resumeRecording = resumeRecording;
    window.stopRecording = stopRecording;
    window.restartRecording = restartRecording;
    window.saveDraft = saveDraft;
    window.uploadRecording = uploadRecording;
    window.goBackToTheme = goBackToTheme;
    window.goBackToMode = goBackToMode;
    window.goBackToRecording = goBackToRecording;
    window.resetApp = resetApp;
    
    initializeApp();
  });
} else {
  // DOM already loaded, expose functions immediately
  window.selectTheme = selectTheme;
  window.selectMode = selectMode;
  window.startRecording = startRecording;
  window.pauseRecording = pauseRecording;
  window.resumeRecording = resumeRecording;
  window.stopRecording = stopRecording;
  window.restartRecording = restartRecording;
  window.saveDraft = saveDraft;
  window.uploadRecording = uploadRecording;
  window.goBackToTheme = goBackToTheme;
  window.goBackToMode = goBackToMode;
  window.goBackToRecording = goBackToRecording;
  window.resetApp = resetApp;
  
  initializeApp();
}

