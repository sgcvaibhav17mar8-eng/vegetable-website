const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const cartCount = document.querySelector(".cart-count");
let cartItems = 0;

const heroSlides = [...document.querySelectorAll(".hero-image")];
const heroDots = [...document.querySelectorAll(".hero-dots button")];
let activeHeroSlide = 0;
let heroTimer;

function showHeroSlide(index) {
  activeHeroSlide = (index + heroSlides.length) % heroSlides.length;
  heroSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === activeHeroSlide;
    slide.classList.toggle("is-active", isActive);
    slide.setAttribute("aria-hidden", String(!isActive));
  });
  heroDots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === activeHeroSlide;
    dot.classList.toggle("is-active", isActive);
    dot.setAttribute("aria-pressed", String(isActive));
  });
}

if (heroSlides.length > 1 && heroSlides.length === heroDots.length) {
  const restartHeroTimer = () => {
    window.clearInterval(heroTimer);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heroTimer = window.setInterval(() => showHeroSlide(activeHeroSlide + 1), 5000);
    }
  };

  document.querySelector(".hero-arrow:first-of-type").addEventListener("click", () => {
    showHeroSlide(activeHeroSlide - 1);
    restartHeroTimer();
  });
  document.querySelector(".hero-arrow:last-of-type").addEventListener("click", () => {
    showHeroSlide(activeHeroSlide + 1);
    restartHeroTimer();
  });
  heroDots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      showHeroSlide(index);
      restartHeroTimer();
    });
  });
  restartHeroTimer();
}

const testimonialPanel = document.querySelector(".testimonial-panel");
if (testimonialPanel) {
  const testimonialCopy = testimonialPanel.querySelector(".testimonial-copy");
  const testimonialQuote = testimonialCopy.querySelector("blockquote");
  const testimonialAuthor = testimonialCopy.querySelector(".testimonial-author");
  const testimonialDots = [...testimonialCopy.querySelectorAll(".testimonial-dots button")];
  const testimonials = [
    {
      quote: "“Absolutely amazing quality! The fruits are so fresh and packaging is premium. Highly recommended!”",
      author: "— Happy Customer"
    },
    {
      quote: "“Everything arrived fresh and beautifully packed. Ordering our weekly produce is so easy now!”",
      author: "— Happy Customer"
    },
    {
      quote: "“The produce was excellent and the delivery was right on time. We’ll definitely order again!”",
      author: "— Happy Customer"
    }
  ];
  let activeTestimonial = 0;
  let testimonialTimer;
  let testimonialChangeTimer;

  const showTestimonial = (index) => {
    activeTestimonial = (index + testimonials.length) % testimonials.length;
    window.clearTimeout(testimonialChangeTimer);
    testimonialCopy.classList.add("is-changing");
    testimonialChangeTimer = window.setTimeout(() => {
      testimonialQuote.textContent = testimonials[activeTestimonial].quote;
      testimonialAuthor.textContent = testimonials[activeTestimonial].author;
      testimonialDots.forEach((dot, dotIndex) => {
        const isActive = dotIndex === activeTestimonial;
        dot.classList.toggle("is-active", isActive);
        dot.setAttribute("aria-pressed", String(isActive));
      });
      testimonialCopy.classList.remove("is-changing");
    }, 250);
  };

  const restartTestimonialTimer = () => {
    window.clearInterval(testimonialTimer);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      testimonialTimer = window.setInterval(() => {
        showTestimonial(activeTestimonial + 1);
      }, 5000);
    }
  };

  testimonialPanel.querySelector(".testimonial-next").addEventListener("click", () => {
    showTestimonial(activeTestimonial + 1);
    restartTestimonialTimer();
  });
  testimonialDots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      showTestimonial(index);
      restartTestimonialTimer();
    });
  });
  restartTestimonialTimer();
}

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
      primaryNav.classList.remove("is-open");
    }
  });
}

document.querySelectorAll(".product-card").forEach((card) => {
  const quantity = card.querySelector(".quantity-control span");
  const addButton = card.querySelector(".add-cart");

  card.querySelector(".quantity-minus").addEventListener("click", () => {
    quantity.textContent = String(Math.max(1, Number(quantity.textContent) - 1));
  });

  card.querySelector(".quantity-plus").addEventListener("click", () => {
    quantity.textContent = String(Number(quantity.textContent) + 1);
  });

  card.querySelector(".wish-button").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const isLoved = button.classList.toggle("is-loved");
    button.textContent = isLoved ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(isLoved));
  });

  addButton.addEventListener("click", () => {
    cartItems += Number(quantity.textContent);
    cartCount.textContent = String(cartItems);
    document.querySelector(".cart-button").setAttribute("aria-label", `Shopping cart, ${cartItems} items`);
    addButton.classList.add("added");
    addButton.innerHTML = "Added <span>✓</span>";
    window.setTimeout(() => {
      addButton.classList.remove("added");
      addButton.innerHTML = "Add to Cart <span>+</span>";
    }, 1100);
  });
});

document.querySelector(".search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = document.querySelector("#site-search").value.trim().toLowerCase();
  if (!query) return;
  const product = [...document.querySelectorAll(".product-card")]
    .find((card) => card.dataset.product.toLowerCase().includes(query));
  (product || document.querySelector("#products")).scrollIntoView({ behavior: "smooth", block: "center" });
});

document.querySelector(".newsletter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const emailInput = document.querySelector("#newsletter-email");
  if (!emailInput.reportValidity()) return;
  document.querySelector(".newsletter-message").textContent = "Thanks for subscribing!";
  emailInput.value = "";
});

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());