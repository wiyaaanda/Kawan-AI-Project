// Backend API base URL
const API_BASE_URL = 'http://localhost:3000';

// Application State
let currentSessionId = localStorage.getItem('kawan_sessionId') || null;
let selectedGenderKawan = 'Wanita';

// SVG Icons for Avatars
const AVATAR_SVGS = {
  Wanita: `<path d="M12 2a5 5 0 0 1 5 5c0 2.3-1.5 4.3-3.6 4.8C16.8 12.8 19 15.1 19 18v1H5v-1c0-2.9 2.2-5.2 5.6-6.2C8.5 11.3 7 9.3 7 7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3c0 1.7 1.3 3 3 3s3-1.3 3-3a3 3 0 0 0-3-3z"/>`,
  'Laki-laki': `<path d="M12 2a5 5 0 0 1 5 5c0 2.1-1.3 3.9-3.1 4.6 2.7.9 4.6 3.2 4.6 6.4v1H5.5v-1c0-3.2 1.9-5.5 4.6-6.4C8.3 10.9 7 9.1 7 7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3c0 1.7 1.3 3 3 3s3-1.3 3-3a3 3 0 0 0-3-3z"/>`
};

// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
  const onboardingScreen = document.getElementById('onboardingScreen');
  const chatScreen = document.getElementById('chatScreen');
  const onboardingForm = document.getElementById('onboardingForm');
  const namaInput = document.getElementById('namaInput');
  const tanggalLahirInput = document.getElementById('tanggalLahirInput');
  const btnStart = document.getElementById('btnStart');
  const errorToast = document.getElementById('errorToast');
  const mascotAvatar = document.getElementById('mascotAvatar');
  const mascotSvg = document.getElementById('mascotSvg');
  
  const chatHeaderAvatar = document.getElementById('chatHeaderAvatar');
  const chatHeaderSvg = document.getElementById('chatHeaderSvg');
  const chatHeaderSub = document.getElementById('chatHeaderSub');

  const messagesContainer = document.getElementById('messagesContainer');
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const btnSend = document.getElementById('btnSend');
  const btnReset = document.getElementById('btnReset');

  // Radio buttons event listener for Kawan Avatar Preview
  const genderKawanRadios = document.querySelectorAll('input[name="genderKawan"]');
  genderKawanRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      updateMascotPreview(e.target.value);
    });
  });

  // Helper: Format Current Time
  function getFormattedTime() {
    const now = new Date();
    return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  // Helper: Update Mascot Preview on Radio Change
  function updateMascotPreview(gender) {
    selectedGenderKawan = gender;
    if (gender === 'Wanita') {
      mascotAvatar.className = 'mascot-avatar wanita';
      mascotSvg.innerHTML = AVATAR_SVGS.Wanita;
    } else {
      mascotAvatar.className = 'mascot-avatar laki';
      mascotSvg.innerHTML = AVATAR_SVGS['Laki-laki'];
    }
  }

  // Helper: Apply Avatar & Profile Theme to Chat Header
  function applyChatProfileTheme(gender) {
    const isWanita = gender === 'Wanita';
    chatHeaderAvatar.className = `avatar-sm ${isWanita ? 'wanita' : 'laki'}`;
    chatHeaderSvg.innerHTML = isWanita ? AVATAR_SVGS.Wanita : AVATAR_SVGS['Laki-laki'];
    chatHeaderSub.innerHTML = `<span class="online-dot"></span> Online • Teman ${gender}`;
  }

  // Helper: Show Toast Error
  function showError(msg) {
    errorToast.textContent = msg;
    errorToast.style.display = 'block';
  }

  function hideError() {
    errorToast.style.display = 'none';
    errorToast.textContent = '';
  }

  // 1. Onboarding API Call: POST /api/start
  if (onboardingForm) {
    onboardingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();

      const nama = namaInput.value.trim();
      const tanggalLahir = tanggalLahirInput.value;
      const jenisKelamin = document.querySelector('input[name="jenisKelamin"]:checked')?.value || 'Laki-laki';
      const genderKawan = document.querySelector('input[name="genderKawan"]:checked')?.value || 'Wanita';

      if (!nama || !tanggalLahir) {
        showError('Mohon isi nama panggilan dan tanggal lahir kamu ya.');
        return;
      }

      // Show loading state
      btnStart.disabled = true;
      btnStart.innerHTML = `<div class="spinner"></div><span>Menghubungkan...</span>`;

      try {
        const response = await fetch(`${API_BASE_URL}/api/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nama, tanggalLahir, jenisKelamin, genderKawan }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Gagal memulai sesi chat.');
        }

        // Save session ID & profile
        currentSessionId = data.sessionId;
        localStorage.setItem('kawan_sessionId', currentSessionId);
        localStorage.setItem('kawan_genderKawan', genderKawan);

        // Apply visual theme to header & avatars
        applyChatProfileTheme(genderKawan);

        // Transition to chat screen
        switchToChatScreen();

        // Add first greeting message from AI
        if (data.reply) {
          addMessage('ai', data.reply, genderKawan);
        }

      } catch (err) {
        console.error(err);
        showError(err.message || 'Gagal terhubung ke server backend Express.');
      } finally {
        btnStart.disabled = false;
        btnStart.innerHTML = `
          <span>Mulai Ngobrol</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        `;
      }
    });
  }

  // Switch screen smoothly
  function switchToChatScreen() {
    onboardingScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');
    setTimeout(() => {
      messageInput.focus();
    }, 400);
  }

  // 2. Add Message Bubble to Container
  function addMessage(sender, text, genderKawan = selectedGenderKawan) {
    const row = document.createElement('div');
    row.className = `message-row ${sender}`;

    const isAi = sender === 'ai';
    const isWanita = genderKawan === 'Wanita';
    const avatarClass = isWanita ? 'wanita' : 'laki';
    const avatarSvgContent = isWanita ? AVATAR_SVGS.Wanita : AVATAR_SVGS['Laki-laki'];

    const avatarHtml = isAi ? `
      <div class="bubble-avatar ${avatarClass}">
        <svg viewBox="0 0 24 24">
          ${avatarSvgContent}
        </svg>
      </div>` : '';

    row.innerHTML = `
      ${avatarHtml}
      <div class="bubble-content">
        <div class="bubble-text">${escapeHtml(text)}</div>
        <div class="bubble-time">${getFormattedTime()}</div>
      </div>
    `;

    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  // HTML escape to prevent XSS
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // 3. Typing Indicator
  function showTypingIndicator() {
    const isWanita = selectedGenderKawan === 'Wanita';
    const avatarClass = isWanita ? 'wanita' : 'laki';
    const avatarSvgContent = isWanita ? AVATAR_SVGS.Wanita : AVATAR_SVGS['Laki-laki'];

    const row = document.createElement('div');
    row.id = 'typingIndicatorRow';
    row.className = 'message-row ai';
    row.innerHTML = `
      <div class="bubble-avatar ${avatarClass}">
        <svg viewBox="0 0 24 24">
          ${avatarSvgContent}
        </svg>
      </div>
      <div class="bubble-content">
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    `;
    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicatorRow');
    if (indicator) {
      indicator.remove();
    }
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // 4. Send Message API Call: POST /api/chat
  if (chatForm) {
    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = messageInput.value.trim();

      if (!message) return;
      if (!currentSessionId) {
        alert('Sesi kamu sudah berakhir. Kembali ke layar awal.');
        resetSession();
        return;
      }

      // Clear input & append user message bubble immediately
      messageInput.value = '';
      addMessage('user', message);

      // Show typing indicator
      showTypingIndicator();
      btnSend.disabled = true;

      try {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: currentSessionId,
            message: message
          }),
        });

        const data = await response.json();
        removeTypingIndicator();

        if (!response.ok) {
          throw new Error(data.message || 'Gagal mengirim pesan.');
        }

        if (data.reply) {
          addMessage('ai', data.reply, selectedGenderKawan);
        }
      } catch (err) {
        console.error(err);
        removeTypingIndicator();
        addMessage('ai', `⚠️ Maaf, ada kendala: ${err.message}`, selectedGenderKawan);
      } finally {
        btnSend.disabled = false;
        messageInput.focus();
      }
    });
  }

  // Reset session listener
  if (btnReset) {
    btnReset.addEventListener('click', resetSession);
  }

  // Reset session to start over
  function resetSession() {
    localStorage.removeItem('kawan_sessionId');
    localStorage.removeItem('kawan_genderKawan');
    currentSessionId = null;
    messagesContainer.innerHTML = `
      <div class="date-divider">
        <span>Hari ini</span>
      </div>
    `;
    chatScreen.classList.add('hidden');
    onboardingScreen.classList.remove('hidden');
    namaInput.value = '';
    tanggalLahirInput.value = '';
    hideError();
  }
});
