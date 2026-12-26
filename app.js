// FilmChats app. Supabase is optional; the page includes a complete local demo
// until project URL and anon key are configured.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
let isSignup = false;
let currentUser = null;
let activeReviewId = null;

const demoReviews = [
  { id:"1", movie_title:"Dune: Part Two", rating:9, poster_url:"", created_at:"2026-12-24", user_id:"demo", body:"Colossal, intimate, and wildly ambitious. The final act makes every quiet moment in the first half feel inevitable.", author:"Maya Chen", theme:"dune", comments:["The sound design was incredible.","That final battle was so tense."] },
  { id:"2", movie_title:"Perfect Days", rating:8.5, poster_url:"", created_at:"2026-12-22", user_id:"demo", body:"A calm reminder to notice the life already happening around you. Beautifully patient filmmaking.", author:"Oliver Grant", theme:"perfect", comments:["Koji Yakusho was perfect.","The analog camera scenes were a lovely touch."] },
  { id:"3", movie_title:"The Substance", rating:8, poster_url:"", created_at:"2026-12-20", user_id:"demo", body:"Brutal, bizarre, and completely committed to its idea. Not for everyone, but impossible to ignore.", author:"Nina Park", theme:"substance", comments:["That final 20 minutes!"] },
  { id:"4", movie_title:"Challengers", rating:8.5, poster_url:"", created_at:"2026-12-18", user_id:"demo", body:"A kinetic love triangle where every glance feels like a match point. Stylish, funny, and electric.", author:"Alex Rivera", theme:"challengers", comments:["The camera work made tennis feel dangerous.","Zendaya was fantastic."] }
];
let localReviews = JSON.parse(localStorage.getItem("filmchats_reviews") || "null") || [...demoReviews];
const demoComments = {};

function message(id, text) { $(id).textContent = text || ""; }
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function updateAccount() {
  $("user-label").textContent = currentUser ? (currentUser.email || "Signed in") : "Not signed in";
  $("login-open").classList.toggle("hidden", !!currentUser);
  $("logout").classList.toggle("hidden", !currentUser);
}
async function loadSession() {
  if (!db) return;
  const { data } = await db.auth.getSession();
  currentUser = data.session?.user || null;
  updateAccount();
  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateAccount();
  });
}
async function loadReviews() {
  let data;
  if (db) {
    const result = await db.from("reviews").select("id,movie_title,poster_url,rating,body,created_at,user_id").order("created_at", {ascending:false}).limit(60);
    if (result.error) { $("reviews").innerHTML = `<div class="empty-state">Could not load reviews: ${escapeHtml(result.error.message)}</div>`; return; }
    data = result.data;
  } else {
    data = localReviews;
  }
  if (!data?.length) { $("reviews").innerHTML = '<div class="empty-state">No reviews yet. Be the first to share one!</div>'; return; }
  $("reviews").innerHTML = data.map(r => `
    <article class="review-card">
      <div class="poster poster-${escapeHtml(r.theme || "default")}" ${r.poster_url ? `style="background-image:linear-gradient(#0002,#0005),url('${escapeHtml(r.poster_url)}')"` : ""}>
        ${r.poster_url ? "" : `<span>${escapeHtml(r.movie_title)}</span>`}
      </div>
      <div class="review-content">
        <div class="review-meta"><h3>${escapeHtml(r.movie_title)}</h3><span class="score">★ ${Number(r.rating).toFixed(r.rating % 1 ? 1 : 0)}/10</span></div>
        <p class="author">${escapeHtml(r.author || "Community review")} · ${new Date(r.created_at).toLocaleDateString()}</p>
        <p class="review-text">${escapeHtml(r.body)}</p>
        <div class="card-actions">
          <button class="small-btn" data-comments="${r.id}">Comments</button>
          ${currentUser?.id === r.user_id ? `<button class="small-btn" data-delete="${r.id}">Delete</button>` : ""}
        </div>
      </div>
    </article>`).join("");
}
async function openComments(reviewId) {
  activeReviewId = String(reviewId);
  let review, comments, error;
  if (db) {
    const [reviewResult, commentsResult] = await Promise.all([
      db.from("reviews").select("movie_title").eq("id", reviewId).single(),
      db.from("comments").select("id,body,created_at,user_id").eq("review_id", reviewId).order("created_at")
    ]);
    review = reviewResult.data;
    comments = commentsResult.data;
    error = commentsResult.error;
  } else {
    review = localReviews.find(r => String(r.id) === activeReviewId);
    comments = (demoComments[activeReviewId] || review?.comments?.map((body, i) => ({id:i,body})) || []).map(c => ({...c, body:c.body}));
  }
  $("comments-content").innerHTML = `<p class="eyebrow">COMMUNITY DISCUSSION</p><h2>${escapeHtml(review?.movie_title || "Review comments")}</h2>
    <div>${error ? `<p class="muted">${escapeHtml(error.message)}</p>` : (comments?.length ? comments.map(c=>`<div class="comment"><b>Community member</b><p>${escapeHtml(c.body)}</p></div>`).join("") : '<p class="muted">No comments yet. Start the conversation.</p>')}</div>
    <form id="comment-form" class="comment-form"><textarea id="comment-body" rows="3" maxlength="1000" required placeholder="Write a respectful comment..."></textarea><button class="btn btn-primary" style="margin-top:10px">Post comment</button><p id="comment-message" class="form-message"></p></form>`;
  $("comments-dialog").showModal();
  $("comment-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (!currentUser) { message("comment-message", "Please log in to comment."); return; }
    const body = $("comment-body").value.trim();
    if (db) {
      const {error: insertError} = await db.from("comments").insert({review_id:activeReviewId,user_id:currentUser.id,body});
      if (insertError) { message("comment-message", insertError.message); return; }
    } else {
      demoComments[activeReviewId] = [...(demoComments[activeReviewId] || review?.comments?.map(body => ({body})) || []), {body}];
    }
    await openComments(activeReviewId);
  });
}
$("reviews").addEventListener("click", async e => {
  const c = e.target.closest("[data-comments]");
  const d = e.target.closest("[data-delete]");
  if (c) openComments(c.dataset.comments);
  if (d && confirm("Delete your review?")) {
    if (db) {
      const {error} = await db.from("reviews").delete().eq("id", d.dataset.delete);
      if (error) alert(error.message); else loadReviews();
    } else {
      localReviews = localReviews.filter(r => String(r.id) !== d.dataset.delete);
      localStorage.setItem("filmchats_reviews", JSON.stringify(localReviews));
      loadReviews();
    }
  }
});
$("rating").addEventListener("input", e => $("rating-value").textContent = `${e.target.value}/10`);
$("login-open").addEventListener("click", () => { isSignup = false; $("auth-title").textContent = "Welcome back"; $("auth-submit").textContent = "Log in"; $("toggle-auth").textContent = "Need an account? Sign up"; $("auth-dialog").showModal(); });
$("toggle-auth").addEventListener("click", () => {
  isSignup = !isSignup;
  $("auth-title").textContent = isSignup ? "Create your account" : "Welcome back";
  $("auth-submit").textContent = isSignup ? "Sign up" : "Log in";
  $("toggle-auth").textContent = isSignup ? "Already have an account? Log in" : "Need an account? Sign up";
  $("auth-password").autocomplete = isSignup ? "new-password" : "current-password";
  message("auth-message", "");
});
$("auth-form").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("auth-email").value.trim(), password = $("auth-password").value;
  if (db) {
    const result = isSignup ? await db.auth.signUp({email,password}) : await db.auth.signInWithPassword({email,password});
    if (result.error) { message("auth-message", result.error.message); return; }
    message("auth-message", isSignup ? "Account created. Check your email if confirmation is enabled." : "Logged in successfully.");
    if (!isSignup) $("auth-dialog").close();
    await loadSession();
  } else {
    currentUser = {id:"local-user",email};
    updateAccount();
    $("auth-dialog").close();
  }
});
$("logout").addEventListener("click", async () => { if (db) await db.auth.signOut(); currentUser = null; updateAccount(); loadReviews(); });
$("review-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentUser) { message("form-message", "Please log in before publishing a review."); $("auth-dialog").showModal(); return; }
  const payload = {id:`local-${Date.now()}`,user_id:currentUser.id,movie_title:$("movie-title").value.trim(),poster_url:$("poster-url").value.trim() || null,rating:Number($("rating").value),body:$("review-body").value.trim(),created_at:new Date().toISOString(),author:"Your review"};
  if (db) {
    const {error} = await db.from("reviews").insert(payload);
    if (error) { message("form-message", error.message); return; }
  } else {
    localReviews.unshift(payload);
    localStorage.setItem("filmchats_reviews", JSON.stringify(localReviews));
  }
  e.target.reset(); $("rating").value = 8; $("rating-value").textContent = "8/10";
  message("form-message", "Your review has been published!");
  loadReviews();
});
$("refresh").addEventListener("click", loadReviews);
if (db) { loadSession().then(loadReviews); } else { updateAccount(); loadReviews(); }
