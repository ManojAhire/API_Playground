/**
 * app.js — Public API Playground
 *
 * Four independent modules, each responsible for:
 *   1. Triggering a fetch() on button click
 *   2. Showing a loading state while waiting
 *   3. Rendering the result on success
 *   4. Showing a clear error message on failure
 *
 * All network calls use async/await for readability.
 */

"use strict";

/* ═══════════════════════════════════════════════════════
   SHARED HELPERS
   ═══════════════════════════════════════════════════════ */

/**
 * Renders a spinner + loading text inside the given container element.
 * @param {HTMLElement} el - The result area to show the loader in.
 */
function showLoading(el) {
  el.innerHTML = `
    <div class="loader">
      <div class="spinner"></div>
      <span class="loading-text">Fetching data…</span>
    </div>`;
}

/**
 * Renders a styled error message inside the given container element.
 * @param {HTMLElement} el  - The result area to show the error in.
 * @param {string}     msg - Human-readable error message.
 */
function showError(el, msg) {
  el.innerHTML = `
    <div class="error-box">
      <span class="error-icon">⚠️</span>
      <span class="error-msg">
        <strong>Oops!</strong> ${msg}
      </span>
    </div>`;
}

/**
 * Generic fetch wrapper with async/await.
 * Throws a descriptive Error if the HTTP response is not OK.
 * @param {string} url - The API endpoint to fetch.
 * @returns {Promise<any>} Parsed JSON data.
 */
async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    // Include HTTP status in the error for better diagnostics
    throw new Error(`HTTP ${response.status} — ${response.statusText}`);
  }
  return response.json();
}

/**
 * Picks N unique random items from an array.
 * Used by the Posts card to select 3 random posts.
 * @param {Array}  arr - Source array.
 * @param {number} n   - Number of items to pick.
 * @returns {Array} Randomly selected sub-array.
 */
function pickRandom(arr, n) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}


/* ═══════════════════════════════════════════════════════
   CARD 1 — DOG FINDER
   API: https://dog.ceo/api/breeds/image/random
   Response shape: { message: "<imageUrl>", status: "success" }
   ═══════════════════════════════════════════════════════ */

(function initDogCard() {
  // DOM references
  const btnDog     = document.getElementById("btn-dog");
  const resultDog  = document.getElementById("result-dog");
  const dogExtras  = document.getElementById("dog-extras");
  const btnCopy    = document.getElementById("btn-copy-url");
  const copyFeedback = document.getElementById("copy-feedback");

  // Store the latest image URL so the Copy button can use it
  let currentImageUrl = "";

  /**
   * Extracts the breed name from the dog.ceo image URL.
   * URL pattern: .../breeds/<breed-name>/<filename>.jpg
   * For hyphenated breeds (e.g., "bull-mastiff"), join the parts with a space.
   * @param {string} url - The full image URL string.
   * @returns {string} Human-readable breed name, e.g. "Bull Mastiff".
   */
  function extractBreed(url) {
    // Example URL: https://images.dog.ceo/breeds/hound-afghan/n02088094_1003.jpg
    const parts   = url.split("/");               // split path segments
    const breedRaw = parts[parts.indexOf("breeds") + 1] ?? "Unknown";
    return breedRaw
      .split("-")                                 // ["bull", "mastiff"]
      .map(w => w.charAt(0).toUpperCase() + w.slice(1)) // Capitalise each word
      .join(" ");                                  // "Bull Mastiff"
  }

  /**
   * Fetches a random dog image and renders it with breed info.
   */
  async function getDog() {
    btnDog.disabled = true;
    showLoading(resultDog);
    dogExtras.classList.add("hidden");

    try {
      const data = await fetchJSON("https://dog.ceo/api/breeds/image/random");

      // data.message holds the image URL
      currentImageUrl = data.message;
      const breed     = extractBreed(currentImageUrl);

      // Build the result HTML
      resultDog.innerHTML = `
        <div class="dog-result">
          <img
            class="dog-image"
            src="${currentImageUrl}"
            alt="A random ${breed}"
            loading="lazy"
          />
          <p class="dog-breed">🐾 Breed: <span>${breed}</span></p>
        </div>`;

      // Show the extra controls now that we have data
      dogExtras.classList.remove("hidden");

    } catch (err) {
      // Display the error message to the user
      showError(resultDog, `Could not fetch a dog image. ${err.message}`);
    } finally {
      // Always re-enable the button, success or failure
      btnDog.disabled = false;
    }
  }

  /**
   * Copies the current dog image URL to the clipboard.
   * Uses the modern Clipboard API with async/await.
   */
  async function copyImageUrl() {
    if (!currentImageUrl) return;

    try {
      await navigator.clipboard.writeText(currentImageUrl);

      // Show a brief "Copied!" confirmation, then hide it
      copyFeedback.classList.remove("hidden");
      setTimeout(() => copyFeedback.classList.add("hidden"), 2000);
    } catch {
      alert("Clipboard access was denied. Please copy the URL manually.");
    }
  }

  // Attach event listeners
  btnDog.addEventListener("click", getDog);
  btnCopy.addEventListener("click", copyImageUrl);
})();


/* ═══════════════════════════════════════════════════════
   CARD 2 — JOKE GENERATOR
   API: https://official-joke-api.appspot.com/random_joke
   Response shape: { setup: "...", punchline: "...", type: "...", id: 0 }
   ═══════════════════════════════════════════════════════ */

(function initJokeCard() {
  const btnJoke     = document.getElementById("btn-joke");
  const btnNextJoke = document.getElementById("btn-next-joke");
  const resultJoke  = document.getElementById("result-joke");

  /**
   * Fetches a random joke and renders setup + punchline.
   */
  async function getJoke() {
    btnJoke.disabled     = true;
    btnNextJoke.disabled = true;
    showLoading(resultJoke);

    try {
      const data = await fetchJSON(
        "https://official-joke-api.appspot.com/random_joke"
      );

      resultJoke.innerHTML = `
        <div class="joke-box">
          <p class="joke-setup">💬 ${data.setup}</p>
          <hr class="joke-divider" />
          <p class="joke-punchline">😂 ${data.punchline}</p>
        </div>`;

      // Show "Next Joke" after the first successful fetch
      btnNextJoke.classList.remove("hidden");

    } catch (err) {
      showError(resultJoke, `Could not load a joke right now. ${err.message}`);
    } finally {
      btnJoke.disabled     = false;
      btnNextJoke.disabled = false;
    }
  }

  // Both "Get Joke" and "Next Joke" call the same function
  btnJoke.addEventListener("click", getJoke);
  btnNextJoke.addEventListener("click", getJoke);
})();


/* ═══════════════════════════════════════════════════════
   CARD 3 — RANDOM USER PROFILE
   API: https://randomuser.me/api/
   Response shape: { results: [ { name, email, location, phone, dob, picture } ] }
   ═══════════════════════════════════════════════════════ */

(function initUserCard() {
  const btnUser    = document.getElementById("btn-user");
  const resultUser = document.getElementById("result-user");

  /**
   * Fetches a random user and renders their profile card.
   */
  async function getUser() {
    btnUser.disabled = true;
    showLoading(resultUser);

    try {
      const data = await fetchJSON("https://randomuser.me/api/");

      // The API always returns an array in `results`; we need index 0
      const user = data.results[0];

      // Destructure the fields we need
      const { name, email, location, phone, dob, picture } = user;
      const fullName = `${name.first} ${name.last}`;
      const country  = location.country;
      const age      = dob.age;

      resultUser.innerHTML = `
        <div class="user-card">
          <img
            class="user-avatar"
            src="${picture.large}"
            alt="Profile photo of ${fullName}"
          />
          <strong class="user-name">${fullName}</strong>
          <div class="user-details">
            <div class="detail-chip">
              <div class="detail-label">Email</div>
              <div class="detail-value">${email}</div>
            </div>
            <div class="detail-chip">
              <div class="detail-label">Country</div>
              <div class="detail-value">${country}</div>
            </div>
            <div class="detail-chip">
              <div class="detail-label">Age</div>
              <div class="detail-value">${age} years</div>
            </div>
            <div class="detail-chip">
              <div class="detail-label">Phone</div>
              <div class="detail-value">${phone}</div>
            </div>
          </div>
        </div>`;

    } catch (err) {
      showError(resultUser, `Could not load user profile. ${err.message}`);
    } finally {
      btnUser.disabled = false;
    }
  }

  btnUser.addEventListener("click", getUser);
})();


/* ═══════════════════════════════════════════════════════
   CARD 4 — JSONPLACEHOLDER POSTS
   API: https://jsonplaceholder.typicode.com/posts
   Response shape: Array of { id, title, body, userId }
   ═══════════════════════════════════════════════════════ */

(function initPostsCard() {
  const btnPosts    = document.getElementById("btn-posts");
  const resultPosts = document.getElementById("result-posts");

  /**
   * Fetches all posts, picks 3 at random, and renders them.
   */
  async function getPosts() {
    btnPosts.disabled = true;
    showLoading(resultPosts);

    try {
      const allPosts = await fetchJSON(
        "https://jsonplaceholder.typicode.com/posts"
      );

      // Randomly select 3 posts from the full list of 100
      const randomPosts = pickRandom(allPosts, 3);

      // Build the post items HTML using Array.map + join
      const postsHTML = randomPosts
        .map(
          (post, i) => `
            <div class="post-item">
              <div class="post-index">Post ${i + 1} — ID #${post.id}</div>
              <div class="post-title">${post.title}</div>
              <div class="post-body">${post.body}</div>
            </div>`
        )
        .join("");

      resultPosts.innerHTML = `<div class="posts-list">${postsHTML}</div>`;

    } catch (err) {
      showError(resultPosts, `Could not load posts. ${err.message}`);
    } finally {
      btnPosts.disabled = false;
    }
  }

  btnPosts.addEventListener("click", getPosts);
})();
