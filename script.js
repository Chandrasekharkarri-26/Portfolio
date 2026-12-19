// ===================== NEURAL NETWORK BACKGROUND =====================
// Layered neuron columns with synapse lines and travelling spike pulses,
// echoing the SNN ECG classifier. Canvas-based, pauses when tab is hidden.
(function neuralBackground() {
  const host = document.getElementById('particles-js');
  if (!host) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['0, 217, 255', '124, 92, 255', '46, 230, 168'];
  let W = 0, H = 0, dpr = 1;
  let nodes = [], links = [], pulses = [];
  let mouse = { x: -9999, y: -9999 };
  let raf = null, lastSpawn = 0;

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Neuron layers across the screen, like an MLP architecture diagram
    const mobile = W < 768;
    const layerCounts = mobile ? [5, 7, 6, 4] : [6, 9, 8, 6, 4];
    const layers = layerCounts.length;
    nodes = [];
    layerCounts.forEach((count, li) => {
      const x = (W / (layers + 1)) * (li + 1);
      for (let i = 0; i < count; i++) {
        const y = (H / (count + 1)) * (i + 1);
        nodes.push({
          layer: li,
          bx: x + (Math.random() - 0.5) * 70,
          by: y + (Math.random() - 0.5) * 60,
          x: 0, y: 0,
          r: 1.8 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          speed: 0.25 + Math.random() * 0.5,
          drift: 10 + Math.random() * 16,
          color: COLORS[li % COLORS.length],
          glow: 0
        });
      }
    });

    // Synapses: connect each neuron to its nearest neighbours in the next layer
    links = [];
    nodes.forEach((a) => {
      const next = nodes
        .filter((b) => b.layer === a.layer + 1)
        .sort((p, q) => Math.abs(p.by - a.by) - Math.abs(q.by - a.by))
        .slice(0, mobile ? 2 : 3);
      next.forEach((b) => links.push({ a, b }));
    });
    pulses = [];
  }

  function spawnPulse(now) {
    if (now - lastSpawn < 420 || pulses.length > 14 || !links.length) return;
    lastSpawn = now;
    const link = links[Math.floor(Math.random() * links.length)];
    pulses.push({ link, t: 0, speed: 0.006 + Math.random() * 0.01 });
  }

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    const t = now * 0.001;

    nodes.forEach((n) => {
      n.x = n.bx + Math.cos(t * n.speed + n.phase) * n.drift;
      n.y = n.by + Math.sin(t * n.speed * 0.85 + n.phase) * n.drift;
      const dx = n.x - mouse.x, dy = n.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 170) n.glow = Math.max(n.glow, 1 - dist / 170);
      n.glow *= 0.96;
    });

    // Synapse lines
    links.forEach(({ a, b }) => {
      const energy = Math.max(a.glow, b.glow);
      ctx.strokeStyle = 'rgba(' + a.color + ', ' + (0.07 + energy * 0.35) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });

    // Travelling spikes
    spawnPulse(now);
    pulses = pulses.filter((p) => p.t <= 1);
    pulses.forEach((p) => {
      p.t += p.speed;
      const { a, b } = p.link;
      const x = a.x + (b.x - a.x) * p.t;
      const y = a.y + (b.y - a.y) * p.t;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 9);
      grad.addColorStop(0, 'rgba(190, 245, 255, 0.95)');
      grad.addColorStop(0.35, 'rgba(' + a.color + ', 0.55)');
      grad.addColorStop(1, 'rgba(' + a.color + ', 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      if (p.t >= 1) b.glow = 1;
    });

    // Neurons
    nodes.forEach((n) => {
      const pulse = 0.72 + 0.28 * Math.sin(t * 1.6 + n.phase);
      const r = n.r * pulse + n.glow * 2.2;
      const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 5);
      halo.addColorStop(0, 'rgba(' + n.color + ', ' + (0.32 + n.glow * 0.5) + ')');
      halo.addColorStop(1, 'rgba(' + n.color + ', 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r * 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(' + n.color + ', ' + (0.75 + n.glow * 0.25) + ')';
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(240, 252, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, Math.max(0.7, r * 0.38), 0, Math.PI * 2);
      ctx.fill();
    });

    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf === null && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
  }

  build();
  if (reduced) {
    frame(0);
    stop();
  } else {
    start();
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); if (reduced) { frame(0); stop(); } }, 180);
  });
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  window.addEventListener('pointerleave', () => { mouse.x = -9999; mouse.y = -9999; });
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
})();

// ===================== AOS INITIALIZATION =====================
AOS.init({
  duration: 800,
  easing: 'ease-in-out',
  once: true,
  offset: 100
});

// ===================== TYPING ANIMATION =====================
document.addEventListener('DOMContentLoaded', function () {
  const typingElement = document.querySelector('.typing-text');
  if (!typingElement) return;

  const texts = [
    'Physical Design Engineer',
    'VLSI Engineer',
    'FPGA Developer',
    'RISC-V Architect',
    'Neuromorphic ASIC Designer'
  ];

  let textIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  const typingSpeed = 100;
  const deletingSpeed = 50;
  const delayBetweenTexts = 2000;

  function typeText() {
    const currentText = texts[textIndex];
    
    if (isDeleting) {
      typingElement.textContent = currentText.substring(0, charIndex - 1);
      charIndex--;

      if (charIndex === 0) {
        isDeleting = false;
        textIndex = (textIndex + 1) % texts.length;
        setTimeout(typeText, 500);
      } else {
        setTimeout(typeText, deletingSpeed);
      }
    } else {
      typingElement.textContent = currentText.substring(0, charIndex + 1);
      charIndex++;

      if (charIndex === currentText.length) {
        isDeleting = true;
        setTimeout(typeText, delayBetweenTexts);
      } else {
        setTimeout(typeText, typingSpeed);
      }
    }
  }

  typeText();
});

// ===================== NAVBAR SCROLL EFFECT =====================
window.addEventListener('scroll', function () {
  const navbar = document.querySelector('.navbar');
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ===================== SMOOTH SCROLLING FOR NAV LINKS =====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
      
      // Update active nav link
      document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
      });
      this.classList.add('active');
    }
  });
});

// ===================== HAMBURGER MENU =====================
document.addEventListener('DOMContentLoaded', function () {
  const hamburger = document.querySelector('.hamburger');
  const navMenu = document.querySelector('.nav-menu');

  if (!hamburger) return;

  hamburger.addEventListener('click', function () {
    const open = navMenu.classList.toggle('active');
    hamburger.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Close menu when link is clicked
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function () {
      navMenu.classList.remove('active');
      hamburger.classList.remove('active');
    });
  });
});

// ===================== ACTIVE NAV LINK ON SCROLL =====================
window.addEventListener('scroll', function () {
  const sections = document.querySelectorAll('section');
  let current = '';

  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.clientHeight;
    if (pageYOffset >= sectionTop - 200) {
      current = section.getAttribute('id');
    }
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href').slice(1) === current) {
      link.classList.add('active');
    }
  });
});

// ===================== SCROLL TO TOP BUTTON =====================
window.addEventListener('scroll', function () {
  if (window.scrollY > 300) {
    if (!document.querySelector('.scroll-to-top')) {
      const scrollBtn = document.createElement('button');
      scrollBtn.className = 'scroll-to-top';
      scrollBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
      
      scrollBtn.onclick = function () {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      };
      
      document.body.appendChild(scrollBtn);
      
      // Add styles dynamically
      const style = document.createElement('style');
      style.innerHTML = `
        .scroll-to-top {
          position: fixed;
          bottom: 40px;
          right: 40px;
          width: 50px;
          height: 50px;
          background: linear-gradient(135deg, #00d9ff 0%, #0099bb 100%);
          color: #0a0e27;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          box-shadow: 0 0 20px rgba(0, 217, 255, 0.3);
          transition: all 0.3s ease;
          z-index: 999;
          animation: fadeInUp 0.6s ease;
        }
        
        .scroll-to-top:hover {
          transform: translateY(-5px);
          box-shadow: 0 0 40px rgba(0, 217, 255, 0.5);
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `;
      document.head.appendChild(style);
    }
  } else {
    const scrollBtn = document.querySelector('.scroll-to-top');
    if (scrollBtn) {
      scrollBtn.remove();
    }
  }
});

// ===================== COUNTER ANIMATION =====================
function animateCounters() {
  const statCards = document.querySelectorAll('.stat-card h3');
  const speed = 500;

  statCards.forEach(card => {
    const finalValue = card.textContent;
    let currentValue = 0;

    // Extract numeric value
    const numericValue = parseFloat(finalValue);
    if (isNaN(numericValue)) return;

    const increment = numericValue / (speed / 16);
    const decimals = (finalValue.split('.')[1] || '').length;

    function updateCounter() {
      currentValue += increment;
      if (currentValue < numericValue) {
        card.textContent = currentValue.toFixed(decimals);
        requestAnimationFrame(updateCounter);
      } else {
        card.textContent = finalValue;
      }
    }

    updateCounter();
  });
}

// Trigger counter animation when stats section is in view
window.addEventListener('scroll', function () {
  const statsSection = document.querySelector('.about-stats');
  if (!statsSection) return;

  const rect = statsSection.getBoundingClientRect();
  if (rect.top <= window.innerHeight && !statsSection.dataset.animated) {
    statsSection.dataset.animated = 'true';
    animateCounters();
  }
});

// ===================== PROJECT CARD CLICK HANDLER =====================
document.querySelectorAll('.project-card').forEach(card => {
  card.addEventListener('mouseenter', function () {
    this.style.transform = 'translateY(-10px)';
  });

  card.addEventListener('mouseleave', function () {
    this.style.transform = 'translateY(0)';
  });
});

// ===================== SKILL TAG ANIMATION =====================
document.querySelectorAll('.skill-tag').forEach((tag, index) => {
  tag.style.animation = `fadeInUp 0.5s ease ${index * 0.05}s forwards`;
  tag.style.opacity = '0';
});

// ===================== INTERSECTION OBSERVER FOR LAZY ANIMATIONS =====================
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function (entries) {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

document.querySelectorAll('.project-card, .award-card, .experience-card').forEach(el => {
  observer.observe(el);
});

// ===================== FORM SUBMISSION HANDLING =====================
document.addEventListener('DOMContentLoaded', function () {
  const contactForm = document.getElementById('contact-form');
  
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      
      // Get form data
      const formData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        message: document.getElementById('message').value
      };
      
      // Validate
      if (!formData.name || !formData.email || !formData.message) {
        alert('Please fill in all fields');
        return;
      }
      
      // Show success message
      alert('Thank you for your message! I will get back to you soon.');
      contactForm.reset();
    });
  }
});

// ===================== KEYBOARD NAVIGATION =====================
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    const navMenu = document.querySelector('.nav-menu');
    const hamburger = document.querySelector('.hamburger');
    if (navMenu) {
      navMenu.classList.remove('active');
      hamburger.classList.remove('active');
    }
  }
});

// ===================== PREVENT LAYOUT SHIFT =====================
document.addEventListener('DOMContentLoaded', function () {
  const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
  if (scrollBarWidth > 0) {
    document.body.style.overflow = 'overlay';
  }
});

// ===================== PERFORMANCE OPTIMIZATION =====================
// Throttle scroll events for better performance
function throttle(func, limit) {
  let inThrottle;
  return function () {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

const scrollHandler = throttle(function () {
  const navbar = document.querySelector('.navbar');
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}, 100);

window.addEventListener('scroll', scrollHandler);

console.log('Portfolio loaded successfully! Welcome to Karri Chandra Sekhar\'s Portfolio');
