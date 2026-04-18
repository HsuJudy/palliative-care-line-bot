/**
 * Cultural Profile LIFF Page JavaScript
 */

const API_URL = window.location.origin.replace(/\/liff.*$/, '') || 'http://localhost:3000';
const APP_URL = window.APP_URL || API_URL;

// Indigenous ethnicities (16 official groups in Taiwan)
const INDIGENOUS_ETHNICITIES = [
  { id: 'ami', name: '阿美族' },
  { id: 'paiwan', name: '排灣族' },
  { id: 'bunun', name: '布農族' },
  { id: 'tayal', name: '泰雅族' },
  { id: 'rukai', name: '魯凱族' },
  { id: 'saisiyat', name: '賽夏族' },
  { id: 'tsou', name: '鄒族' },
  { id: 'yami', name: '雅美族（達悟族）' },
  { id: 'thao', name: '邵族' },
  { id: 'kavalan', name: '噶瑪蘭族' },
  { id: 'taroko', name: '太魯閣族' },
  { id: 'sakizaya', name: '撒奇萊雅族' },
  { id: 'seediq', name: '賽德克族' },
  { id: 'hla_alua', name: '拉阿魯哇族' },
  { id: 'kanakanavu', name: '卡那卡那富族' },
  { id: 'puyuma', name: '卑南族' },
];

// New immigrant nationalities
const NEW_IMMIGRANT_NATIONALITIES = [
  { id: 'vietnam', name: '越南' },
  { id: 'indonesia', name: '印尼' },
  { id: 'thailand', name: '泰國' },
  { id: 'philippines', name: '菲律賓' },
  { id: 'myanmar', name: '緬甸' },
  { id: 'cambodia', name: '柬埔寨' },
  { id: 'malaysia', name: '馬來西亞' },
  { id: 'other', name: '其他' },
];

let userId = null;

/**
 * Initialize LIFF and load existing profile
 */
async function initialize() {
  try {
    // Initialize LIFF
    if (window.liff && window.LIFF_ID) {
      await window.liff.init({ liffId: window.LIFF_ID });
      
      if (!window.liff.isLoggedIn()) {
        window.liff.login();
        return;
      }
      
      const profile = await window.liff.getProfile();
      userId = profile.userId;
    } else {
      // For development/testing - use a test user ID
      userId = 'test_user_' + Date.now();
      console.warn('LIFF not available, using test user ID:', userId);
    }
    
    // Load existing profile if available
    await loadExistingProfile();
    
    // Setup form handlers
    setupFormHandlers();
    
  } catch (error) {
    console.error('Initialization error:', error);
    showStatus('error', `初始化失敗：${error.message || '未知錯誤'}`);
  }
}

/**
 * Setup form event handlers
 */
function setupFormHandlers() {
  const form = document.getElementById('culturalProfileForm');
  const culturalBackground = document.getElementById('culturalBackground');
  const ethnicityGroup = document.getElementById('ethnicityGroup');
  const ethnicity = document.getElementById('ethnicity');
  
  // Handle cultural background change
  culturalBackground.addEventListener('change', (e) => {
    const background = e.target.value;
    
    if (background === 'indigenous') {
      ethnicityGroup.classList.remove('hidden');
      populateEthnicitySelect(INDIGENOUS_ETHNICITIES);
      ethnicity.required = true;
    } else if (background === 'new-immigrant') {
      ethnicityGroup.classList.remove('hidden');
      populateEthnicitySelect(NEW_IMMIGRANT_NATIONALITIES);
      ethnicity.required = true;
    } else {
      ethnicityGroup.classList.add('hidden');
      ethnicity.required = false;
      ethnicity.value = '';
    }
  });
  
  // Handle form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitProfile();
  });
}

/**
 * Populate ethnicity select with options
 */
function populateEthnicitySelect(options) {
  const select = document.getElementById('ethnicity');
  select.innerHTML = '<option value="">請選擇</option>';
  
  options.forEach(option => {
    const optionElement = document.createElement('option');
    optionElement.value = option.id;
    optionElement.textContent = option.name;
    select.appendChild(optionElement);
  });
}

/**
 * Load existing profile from API
 */
async function loadExistingProfile() {
  if (!userId) return;
  
  try {
    const response = await fetch(`${API_URL}/api/cultural/profile?userId=${userId}`);
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.status === 'success' && data.profile) {
        const profile = data.profile;
        
        // Populate form with existing data
        document.getElementById('culturalBackground').value = profile.culturalBackground || '';
        
        // Trigger change event to show/hide ethnicity field
        document.getElementById('culturalBackground').dispatchEvent(new Event('change'));
        
        if (profile.ethnicity) {
          document.getElementById('ethnicity').value = profile.ethnicity;
        }
        
        // Set languages
        if (profile.languages && profile.languages.length > 0) {
          profile.languages.forEach(lang => {
            const checkbox = document.querySelector(`input[name="languages"][value="${lang}"]`);
            if (checkbox) {
              checkbox.checked = true;
            }
          });
        }
        
        if (profile.religiousBelief) {
          document.getElementById('religiousBelief').value = profile.religiousBelief;
        }
      }
    }
  } catch (error) {
    console.error('Error loading existing profile:', error);
    // Don't show error to user if profile doesn't exist
  }
}

/**
 * Submit profile to API
 */
async function submitProfile() {
  if (!userId) {
    showStatus('error', '無法取得用戶資訊，請重新開啟頁面');
    return;
  }
  
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = '儲存中...';
  
  try {
    // Collect form data
    const formData = {
      userId,
      culturalBackground: document.getElementById('culturalBackground').value,
      ethnicity: document.getElementById('ethnicity').value || null,
      languages: Array.from(document.querySelectorAll('input[name="languages"]:checked'))
        .map(cb => cb.value),
      religiousBelief: document.getElementById('religiousBelief').value || null,
      culturalPreferences: {},
    };
    
    // Validate
    if (!formData.culturalBackground) {
      throw new Error('請選擇文化背景');
    }
    
    if (formData.languages.length === 0) {
      throw new Error('請至少選擇一種語言');
    }
    
    // Submit to API
    const response = await fetch(`${API_URL}/api/cultural/profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
    });
    
    const data = await response.json();
    
    if (response.ok && data.status === 'success') {
      showStatus('success', '文化檔案已儲存！');
      
      // Close window after 2 seconds
      setTimeout(() => {
        if (window.liff) {
          window.liff.closeWindow();
        } else {
          alert('文化檔案已儲存！');
        }
      }, 2000);
    } else {
      throw new Error(data.message || '儲存失敗');
    }
    
  } catch (error) {
    console.error('Error submitting profile:', error);
    showStatus('error', error.message || '儲存失敗，請稍後再試');
    submitBtn.disabled = false;
    submitBtn.textContent = '儲存';
  }
}

/**
 * Show status message
 */
function showStatus(type, message) {
  const statusEl = document.getElementById('status');
  statusEl.className = `status ${type}`;
  statusEl.textContent = message;
  statusEl.style.display = 'block';
  
  // Auto-hide after 5 seconds (except for success which closes window)
  if (type !== 'success') {
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 5000);
  }
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

