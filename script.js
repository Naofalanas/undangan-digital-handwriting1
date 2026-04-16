/* =========================================
   UNDANGAN DIGITAL - CONFIG & LOGIC
   ========================================= */

// --- Supabase Configuration ---
const SUPABASE_URL = 'https://eaklrdnwodbyzagfitqb.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVha2xyZG53b2RieXphZ2ZpdHFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU5NTc3NDUsImV4cCI6MjA5MTUzMzc0NX0.Utl5GGT4A9DdTc30WzaJZnrggBCuHTthmCdeXpOcD6Q';

let _supabase = null;
let CLIENT_ID = 'demo-client';

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Get CLIENT_ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    CLIENT_ID = urlParams.get('id') || 'demo-client';

    // 1.1 Get Guest Name from URL
    const guestName = urlParams.get('to');
    if (guestName) {
        const guestEl = document.getElementById('displayGuestName');
        if (guestEl) guestEl.textContent = guestName;
    }

    // 2. Initialize Supabase
    try {
        if (typeof window.supabase !== 'undefined') {
            _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            await loadInvitationData();
            await loadWishes();
        }
    } catch (e) {
        console.error('Supabase Init Error:', e);
    }

    // 3. Initialize UI Components
    initRsvpForm();
    initMusicPlayer();
    initCountdown();
    initRsvpModal();
    initNavScrollLogic();
});

/* =========================================
   DATA LOADING
   ========================================= */

async function loadInvitationData() {
    if (!_supabase) return;

    const { data, error } = await _supabase
        .from('wedding_invitations')
        .select('*')
        .eq('client_id', CLIENT_ID)
        .maybeSingle();

    if (error) {
        console.error('Fetch Error:', error);
        return;
    }

    if (data) {
        const s = data.settings;
        if (s) {
            // Names & Branding
            const namesHero = document.getElementById('displayCoupleNamesHero');
            const namesCover = document.getElementById('displayCoupleNamesCover');
            const namesFooter = document.getElementById('displayCoupleNamesFooter');
            const hashtagFooter = document.getElementById('displayHashtagFooter');

            const coupleShort = `${s.groomName.split(' ')[0]} & ${s.brideName.split(' ')[0]}`;
            if (namesHero) namesHero.innerText = coupleShort;
            if (namesCover) namesCover.innerText = coupleShort;
            if (namesFooter) namesFooter.innerText = coupleShort;
            
            // Dynamic Page Title
            document.title = `The Wedding of ${coupleShort}`;
            
            // Use Admin hashtag if available, otherwise compute
            if (hashtagFooter) hashtagFooter.innerText = s.hashtag || `#${s.groomName.split(' ')[0]}${s.brideName.split(' ')[0]}`;

            // Profiles
            updateText('displayGroomName', s.groomName);
            updateText('displayGroomDetails', s.groomOrder + ' ' + (s.groomFather || '') + ' & ' + (s.groomMother || ''));
            updateText('displayBrideName', s.brideName);
            updateText('displayBrideDetails', s.brideOrder + ' ' + (s.brideFather || '') + ' & ' + (s.brideMother || ''));
            
            // Social Media
            if (s.groomIg) {
                const igGroom = document.getElementById('displayGroomIg');
                if (igGroom) {
                    igGroom.href = `https://instagram.com/${s.groomIg.replace('@', '')}`;
                    igGroom.parentElement.style.display = 'flex';
                }
            }
            if (s.brideIg) {
                const igBride = document.getElementById('displayBrideIg');
                if (igBride) {
                    igBride.href = `https://instagram.com/${s.brideIg.replace('@', '')}`;
                    igBride.parentElement.style.display = 'flex';
                }
            }

            // Photos
            updateImg('displayHeroPhoto', s.groomPhoto);
            updateImg('displayGroomPhoto', s.groomPhoto);
            updateImg('displayBridePhoto', s.bridePhoto);

            // Quote
            updateText('displayQuoteText', s.quoteText);
            updateText('displayQuoteSource', s.quoteSource);

            // Akad & Resepsi
            const fmtDate = (d) => new Date(d).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            
            if (s.akadDate) {
                updateText('displayAkadDateTime', `${fmtDate(s.akadDate)} • ${s.akadTime || ''}`);
                updateText('displayAkadVenue', s.akadVenue);
                updateText('displayAkadAddress', s.akadAddress);
                const mapAkad = document.getElementById('btnMapAkad');
                if (mapAkad) mapAkad.href = s.akadMap || '#';
            }

            if (s.resepsiDate) {
                updateText('displayResepsiDateTime', `${fmtDate(s.resepsiDate)} • ${s.resepsiTime || ''}`);
                updateText('displayResepsiVenue', s.resepsiVenue);
                updateText('displayResepsiAddress', s.resepsiAddress);
                const mapRes = document.getElementById('btnMapResepsi');
                if (mapRes) mapRes.href = s.resepsiMap || '#';
            }
            
            // Combined string for header/countdown fallback
            const targetDateStr = s.akadDate || s.resepsiDate;
            if (targetDateStr) {
                const eventDate = new Date(targetDateStr);
                const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                updateText('displayEventDateTime', `${eventDate.toLocaleDateString('id-ID', dateOptions)} at ${s.akadTime || '08:00'}`);
                window.targetDate = eventDate;
            }

            // Gift / Bank
            updateText('displayBankNumber1', s.bank1Number);
            updateText('displayBankDetail1', `${s.bank1Name} • ${s.bank1Holder}`);
            
            const bank2Container = document.getElementById('containerBank2');
            if (s.bank2Number) {
                updateText('displayBankNumber2', s.bank2Number);
                updateText('displayBankDetail2', `${s.bank2Name} • ${s.bank2Holder}`);
                if (bank2Container) bank2Container.style.display = 'block';
            } else if (bank2Container) {
                bank2Container.style.display = 'none';
            }

            // Background Music
            const audio = document.getElementById('bgMusic');
            if (audio && s.musicUrl) {
                audio.querySelector('source').src = s.musicUrl;
                audio.load();
            }
        }

        // Load Gallery
        if (data.gallery && data.gallery.length > 0) {
            renderGallery(data.gallery);
        }

        // Load Story
        if (data.story && data.story.length > 0) {
            renderStory(data.story);
        }
    }
}

async function loadWishes() {
    if (!_supabase) return;

    const { data, error } = await _supabase
        .from('wishes')
        .select('*')
        .eq('client_id', CLIENT_ID)
        .order('created_at', { ascending: false });

    if (!error && data) {
        renderWishes(data);
    }
}

/* =========================================
   UI RENDERING
   ========================================= */

function updateText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function updateImg(id, src) {
    const el = document.getElementById(id);
    if (el && src) el.src = src;
}

function renderGallery(gallery) {
    const container = document.getElementById('displayGalleryContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="space-y-4">
            ${gallery.filter((_, i) => i % 2 === 0).map((item, i) => `
                <div class="p-2 bg-surface-container-lowest shadow-lg rotate-[${i % 2 === 0 ? '1deg' : '-1deg'}]">
                    <div class="sketchy-border overflow-hidden aspect-[4/5]">
                        <img src="${item.url}" alt="${item.alt || 'Gallery'}" class="w-full h-full object-cover" onerror="this.src='assets/img/gallery-1.png'">
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="space-y-4 pt-12">
            ${gallery.filter((_, i) => i % 2 !== 0).map((item, i) => `
                <div class="p-2 bg-surface-container-lowest shadow-lg rotate-[${i % 2 === 0 ? '-2deg' : '2deg'}]">
                    <div class="sketchy-border overflow-hidden aspect-square">
                        <img src="${item.url}" alt="${item.alt || 'Gallery'}" class="w-full h-full object-cover" onerror="this.src='assets/img/gallery-2.png'">
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function renderStory(story) {
    const container = document.getElementById('displayStoryContainer');
    if (!container) return;

    container.innerHTML = story.map((item, i) => `
        <div class="space-y-4 text-center">
            <div class="relative p-3 bg-surface-container-lowest shadow-xl mx-auto max-w-[340px] rotate-[${i % 2 === 0 ? '-1.5deg' : '1.5deg'}]">
                ${item.url ? `
                <div class="aspect-video overflow-hidden bg-stone-200 sketchy-border">
                    <img src="${item.url}" 
                         alt="${item.title}" 
                         class="w-full h-full object-cover"
                         onerror="this.src='assets/img/gallery-1.png'">
                </div>
                ` : ''}
                <div class="mt-6 px-4 pb-4">
                    <p class="font-headline text-2xl text-primary m-0">${item.year}</p>
                    <h4 class="font-headline text-lg text-secondary mt-1 mb-2">${item.title}</h4>
                    <p class="font-body text-sm opacity-70 leading-relaxed mx-auto max-w-[280px]">${item.description}</p>
                </div>
                <div class="absolute -top-4 -right-4 w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center rotate-12 opacity-40">
                    <span class="material-symbols-outlined text-secondary">favorite</span>
                </div>
            </div>
        </div>
    `).join('');
}

function renderWishes(wishes) {
    const container = document.getElementById('displayWishesContainer');
    if (!container) return;

    if (wishes.length === 0) {
        container.innerHTML = '<p class="text-center opacity-40 py-10">Belum ada ucapan...</p>';
        return;
    }

    container.innerHTML = wishes.map((w, i) => {
        // Random style variations
        const rotation = (Math.random() * 4 - 2).toFixed(1); // -2 to 2 degrees
        const isRipped = i % 3 === 0; // Every 3rd card is ripped
        const hasTape = i % 2 === 0; // Every 2nd card has tape
        const tapeColorClass = i % 4 === 0 ? 'is-blue' : '';
        
        return `
            <div class="wish-card ${isRipped ? 'is-ripped' : ''}" style="transform: rotate(${rotation}deg)">
                ${hasTape ? `<div class="washi-tape-effect ${tapeColorClass}"></div>` : ''}
                <div class="wish-card-inner">
                    <div class="flex items-center gap-2 mb-3">
                        <p class="font-headline text-xl text-primary m-0">${w.name}</p>
                        <span class="text-[9px] uppercase tracking-tighter opacity-40 font-stack border border-black/10 px-1.5 py-0.5 rounded">
                            ${w.attendance === 'hadir' ? '✓ Hadir' : '✗ Tidak Hadir'}
                        </span>
                    </div>
                    <p class="font-body text-sm text-on-surface-variant/90 m-0 leading-relaxed italic" style="font-size: 15px;">
                        "${w.message}"
                    </p>
                    <div class="mt-4 flex justify-end">
                        <span class="text-[10px] opacity-30 font-stack">${new Date(w.created_at || w.timestamp).toLocaleDateString('id-ID')}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/* =========================================
   INTERACTIONS
   ========================================= */

function initRsvpForm() {
    const form = document.getElementById('formRsvp');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('rsvpBtnSubmit');
        const name = document.getElementById('rsvpInputName').value;
        const attendance = form.querySelector('input[name="attendance"]:checked').value;
        const message = document.getElementById('rsvpInputMessage').value;

        btn.disabled = true;
        btn.textContent = 'Sending...';

        if (_supabase) {
            const { error } = await _supabase.from('wishes').insert([
                { 
                    client_id: CLIENT_ID,
                    name: name,
                    attendance: attendance,
                    message: message,
                    guest_count: 1 // Default
                }
            ]);

            if (!error) {
                showModal('Terima Kasih!', 'Pesan dan konfirmasi kehadiran Anda telah tersimpan. Sampai jumpa di hari bahagia kami!');
                form.reset();
                loadWishes();
            } else {
                showModal('Maaf!', 'Gagal mengirim RSVP. Silakan coba lagi.', true);
            }
        }

        btn.disabled = false;
        btn.textContent = 'Send RSVP';
    });
}

function initRsvpModal() {
    const modal = document.getElementById('rsvpModal');
    const closeBtn = document.getElementById('closeRsvpModal');
    if (!modal || !closeBtn) return;

    closeBtn.addEventListener('click', () => hideModal());
    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });
}

function showModal(title, message, isError = false) {
    const modal = document.getElementById('rsvpModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    const modalIcon = document.getElementById('modalIcon');

    if (!modal || !modalTitle || !modalMessage || !modalIcon) return;

    modalTitle.innerText = title;
    modalMessage.innerText = message;
    modalIcon.innerText = isError ? 'error' : 'favorite';
    modalIcon.classList.toggle('text-secondary', !isError);
    modalIcon.classList.toggle('text-red-600', isError);

    modal.classList.add('show');
}

function hideModal() {
    const modal = document.getElementById('rsvpModal');
    if (modal) modal.classList.remove('show');
}

function initNavScrollLogic() {
    const topHeader = document.getElementById('topHeader');
    const bottomNav = document.getElementById('bottomNav');
    if (!topHeader || !bottomNav) return;

    const handleScroll = () => {
        if (window.scrollY > 100) {
            topHeader.classList.add('show');
            bottomNav.classList.add('show');
        } else {
            topHeader.classList.remove('show');
            bottomNav.classList.remove('show');
        }
    };

    window.addEventListener('scroll', handleScroll);
    
    // Also trigger when "Open Invitation" is clicked (since it scrolls)
    const openBtn = document.querySelector('a[href="#profiles"]');
    if (openBtn) {
        openBtn.addEventListener('click', (e) => {
            e.preventDefault();
            
            // 1. Unlock Scroll
            document.body.classList.remove('lock-scroll');
            
            // 2. Smooth Scroll to Content
            const targetSection = document.getElementById('profiles');
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth' });
            }
            
            // 3. Trigger UI Reveals & Music
            // We use a small delay to let the scroll start first
            setTimeout(() => {
                topHeader.classList.add('show');
                bottomNav.classList.add('show');
                
                const musicContainer = document.getElementById('musicControlContainer');
                const audio = document.getElementById('bgMusic');
                if (musicContainer) musicContainer.classList.add('show');
                
                if (audio) {
                    audio.play().catch(e => console.log("Music play blocked:", e));
                    const musicIcon = document.getElementById('musicIcon');
                    if (musicIcon) musicIcon.innerText = 'volume_up';
                }
            }, 400);
        });
    }

    // Initial check in case they refresh while scrolled down
    handleScroll();
}

function initMusicPlayer() {
    const btn = document.getElementById('btnMusic');
    const audio = document.getElementById('bgMusic');
    const icon = document.getElementById('musicIcon');
    if (!btn || !audio || !icon) return;

    // Toggle logic
    btn.addEventListener('click', () => {
        if (audio.paused) {
            audio.play().catch(e => console.log('Playback error:', e));
        } else {
            audio.pause();
        }
    });

    // Update UI based on actual audio state
    audio.onplay = () => {
        icon.textContent = 'volume_up';
        btn.classList.add('animate-pulse');
        // Ensure container is shown if manually played
        const container = document.getElementById('musicControlContainer');
        if (container) container.classList.add('show');
    };

    audio.onpause = () => {
        icon.textContent = 'volume_off';
        btn.classList.remove('animate-pulse');
    };
}


function initCountdown() {
    const updateTimer = () => {
        const now = new Date().getTime();
        // Fallback to June 24, 2024 if window.targetDate is not yet set
        const target = (window.targetDate && !isNaN(window.targetDate.getTime())) 
                       ? window.targetDate.getTime() 
                       : new Date('2024-06-24T16:00:00').getTime();
                       
        const diff = target - now;

        const daysEl = document.getElementById('timerDays');
        const hoursEl = document.getElementById('timerHours');
        const minsEl = document.getElementById('timerMins');
        const secsEl = document.getElementById('timerSecs');

        if (!daysEl || !hoursEl || !minsEl) return;

        if (diff < 0) {
            daysEl.textContent = '00';
            hoursEl.textContent = '00';
            minsEl.textContent = '00';
            if (secsEl) secsEl.textContent = '00';
            return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        daysEl.textContent = days.toString().padStart(2, '0');
        hoursEl.textContent = hours.toString().padStart(2, '0');
        minsEl.textContent = mins.toString().padStart(2, '0');
        if (secsEl) secsEl.textContent = secs.toString().padStart(2, '0');
    };

    // Update every second
    if (window.timerInterval) clearInterval(window.timerInterval);
    window.timerInterval = setInterval(updateTimer, 1000);
    updateTimer();
}

// Helper: Copy to Clipboard with Premium Toast
window.copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
        showGlobalToast('Nomor rekening berhasil disalin!');
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
};

function showGlobalToast(msg) {
    // Check if toast already exists
    let toast = document.getElementById('globalToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'globalToast';
        toast.style.cssText = `
            position: fixed;
            bottom: 100px;
            left: 50%;
            transform: translateX(-50%) translateY(20px);
            background: #1E1B4B;
            color: white;
            padding: 12px 24px;
            border-radius: 99px;
            font-size: 14px;
            font-family: 'Short Stack', cursive;
            z-index: 9999;
            opacity: 0;
            transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            box-shadow: 0 10px 25px rgba(0,0,0,0.2);
            pointer-events: none;
        `;
        document.body.appendChild(toast);
    }
    
    toast.textContent = msg;
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(20px)';
    }, 3000);
}
