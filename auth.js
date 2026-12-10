import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cfg = window.LENLANG_CONFIG || {};
const configured = Boolean(cfg.supabaseUrl && cfg.supabasePublishableKey);
let client = null;
let currentUser = null;

const style = document.createElement("style");
style.textContent = `
.account-trigger{border:1px solid #ffffff20;background:#171d32;color:#f5f4ff;border-radius:999px;padding:9px 14px;font-size:11px;font-weight:700;cursor:pointer}
.account-trigger:hover{border-color:#987aff}
.account-layer{position:fixed;inset:0;z-index:30;background:#050713d9;backdrop-filter:blur(12px);display:grid;place-items:center;padding:18px}
.account-layer[hidden]{display:none}
.account-card{width:min(100%,440px);background:#11172a;border:1px solid #ffffff20;border-radius:22px;padding:26px;box-shadow:0 24px 90px #0009;position:relative}
.account-card h2{font-size:25px;margin:8px 0 6px;color:#fff}
.account-card p{color:#a5acc4;font-size:12px;line-height:1.6}
.account-card label{display:block;color:#b8bfd5;font-size:11px;margin:14px 0}
.account-card input{display:block;width:100%;margin-top:7px;padding:13px;border-radius:10px;border:1px solid #ffffff20;background:#090e1c;color:#fff;outline:none}
.account-card input:focus{border-color:#987aff;box-shadow:0 0 0 3px #987aff25}
.account-card button{cursor:pointer}
.account-card .account-submit{width:100%;border:0;border-radius:10px;padding:13px;background:linear-gradient(110deg,#9879ff,#684ed0);color:#fff;font-weight:750;margin-top:10px}
.account-card .account-submit:disabled{opacity:.55;cursor:wait}
.account-card .account-switch{background:none;border:0;color:#b9aaff;font-size:11px;padding:12px 0}
.account-card .account-close{position:absolute;right:16px;top:14px;border:0;background:none;color:#aab1c8;font-size:23px}
.account-password-toggle{border:0;background:none;color:#b9aaff;font-size:10px;padding:5px 0}
.account-message{min-height:20px;color:#a7e8d0!important}
.account-status{font-size:10px;color:#9ba4c0;margin-left:10px}
`;
document.head.append(style);

const layer = document.createElement("div");
layer.className = "account-layer";
layer.hidden = true;
layer.innerHTML = `
  <section class="account-card" role="dialog" aria-modal="true" aria-labelledby="accountTitle">
    <button class="account-close" type="button" aria-label="Close account dialog">×</button>
    <div class="eyebrow">YOUR PRIVATE LEARNING SPACE</div>
    <h2 id="accountTitle">Your account</h2>
    <p class="account-intro">Create an account or sign in to save your profile securely.</p>
    <form id="accountForm" novalidate>
      <div id="nameField"><label>Display name<input name="displayName" autocomplete="name" maxlength="60" required></label></div>
      <label>Email address<input name="email" type="email" autocomplete="email" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" minlength="10" required></label>
      <label id="confirmField">Confirm password<input name="passwordConfirm" type="password" autocomplete="new-password" minlength="10"></label>
      <label id="otpField" hidden>Email verification code<input name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="Enter 6-digit code"></label>
      <button class="account-submit" type="submit">Create account</button>
    </form>
    <button class="account-switch" type="button" id="accountSwitch">Already have an account? Sign in</button>
    <button class="account-switch" type="button" id="accountRecovery">Forgot password?</button>
    <button class="account-switch" type="button" id="accountResend" hidden>Resend verification code</button>
    <p class="account-message" id="accountMessage" role="status" aria-live="polite"></p>
  </section>`;
document.body.append(layer);

const header = document.querySelector("header");
const trigger = document.createElement("button");
trigger.className = "account-trigger";
trigger.type = "button";
trigger.textContent = configured ? "Create account / Sign in" : "Account setup pending";
const status = document.createElement("span");
status.className = "account-status";
if (header) {
  header.prepend(trigger);
  header.append(status);
}
const form = layer.querySelector("#accountForm");
const nameField = layer.querySelector("#nameField");
const emailField = form.elements.email.closest("label");
const confirmField = layer.querySelector("#confirmField");
const otpField = layer.querySelector("#otpField");
const resendBtn = layer.querySelector("#accountResend");
const submit = form.querySelector("button[type=submit]");
const switchBtn = layer.querySelector("#accountSwitch");
const recoveryBtn = layer.querySelector("#accountRecovery");
const message = layer.querySelector("#accountMessage");
for (const input of [form.elements.password, form.elements.passwordConfirm]) {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "account-password-toggle";
  toggle.textContent = "Show password";
  toggle.setAttribute("aria-label", "Show or hide password");
  toggle.addEventListener("click", () => {
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    toggle.textContent = reveal ? "Hide password" : "Show password";
  });
  input.insertAdjacentElement("afterend", toggle);
}
let mode = "signup";

function say(text, error = false) {
  message.textContent = text;
  message.style.color = error ? "#ffaaa9" : "#a7e8d0";
}
function setMode(next) {
  mode = next;
  const titles = {signup:'Create your account',login:'Welcome back',reset:'Reset your password',update:'Choose a new password',verify:'Verify your email'};
  layer.querySelector('#accountTitle').textContent = titles[next] || 'Your account';
  layer.querySelector('.account-intro').textContent =
    next === 'reset' ? 'A password reset link will be sent if the email is registered.' :
    next === 'update' ? 'Choose a new password for your account.' :
    next === 'verify' ? 'Enter the six-digit code sent to your email address.' :
    'Your account will keep your learning profile separate from other users.';
  nameField.hidden = next !== 'signup';
  emailField.hidden = next === 'update';
  form.elements.email.readOnly = next === 'verify';
  form.elements.email.required = next !== 'update';
  confirmField.hidden = next !== 'signup';
  otpField.hidden = next !== 'verify';
  resendBtn.hidden = next !== 'verify';
  form.elements.otp.required = next === 'verify';
  form.elements.passwordConfirm.required = next === 'signup';
  form.elements.displayName.required = next === 'signup';
  form.elements.password.required = next !== 'reset' && next !== 'verify';
  form.elements.password.closest('label').hidden = next === 'reset' || next === 'verify';
  submit.textContent = next === 'signup' ? 'Create account' : next === 'login' ? 'Sign in' : next === 'update' ? 'Update password' : next === 'verify' ? 'Verify code' : 'Send reset link';
  switchBtn.hidden = next === 'reset' || next === 'update' || next === 'verify';
  switchBtn.textContent = next === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account';
  recoveryBtn.hidden = next !== 'login';
  say('');
}
function open() {
  layer.hidden = false;
  setMode("signup");
  if (!configured) say("Backend not connected. Account creation is unavailable until Supabase is configured.", true);
}
function close() { layer.hidden = true; }

window.addEventListener("lenlang:require-auth", open);
layer.querySelector(".account-close").addEventListener("click", close);
layer.addEventListener("click", e => { if (e.target === layer) close(); });
switchBtn.addEventListener("click", () => setMode(mode === "signup" ? "login" : "signup"));
recoveryBtn.addEventListener("click", () => setMode("reset"));
resendBtn.addEventListener("click", async () => {
  const email = String(form.elements.email.value || "").trim();
  if (!email) return say("Enter your email address first.", true);
  resendBtn.disabled = true;
  try {
    const { error } = await client.auth.resend({ type: "signup", email });
    if (error) throw error;
    say("If the account is awaiting verification, a fresh code has been sent. Check your inbox and spam folder.");
  } catch (error) {
    say(error.message || "Could not resend the code. Please wait before trying again.", true);
  } finally {
    resendBtn.disabled = false;
  }
});

if (configured) {
  client = createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  client.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    renderAccountState();
    if (event === 'PASSWORD_RECOVERY') {
      layer.hidden = false;
      setMode('update');
      say('Enter a new password for your account.');
    }
  });
  client.auth.getSession().then(({ data, error }) => {
    if (error) say(error.message, true);
    currentUser = data?.session?.user || null;
    renderAccountState();
  });
}

function renderAccountState() {
  if (!trigger) return;
  if (currentUser) {
    const label = currentUser.user_metadata?.display_name || currentUser.email || "Signed in";
    trigger.textContent = "Sign out";
    status.textContent = "Signed in · " + label;
    trigger.onclick = async () => {
      const { error } = await client.auth.signOut();
      if (error) { open(); say(error.message, true); }
    };
  } else {
    trigger.textContent = configured ? "Create account / Sign in" : "Account setup pending";
    status.textContent = "Local-only mode";
    trigger.onclick = open;
  }
  window.lenlangClient = client;
  window.lenlangCurrentUser = currentUser;
  setTimeout(() => window.dispatchEvent(new CustomEvent("lenlang:auth", { detail: { user: currentUser } })), 0);
}

async function ensureProfile(user, displayName) {
  const name = (displayName || user.user_metadata?.display_name || user.email?.split("@")[0] || "Learner").trim();
  const { error } = await client.from("profiles").upsert({
    user_id: user.id,
    display_name: name.slice(0, 60)
  }, { onConflict: "user_id" });
  if (error) throw error;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!configured || !client) {
    say("Supabase URL and publishable key are not configured yet.", true);
    return;
  }
  const fd = new FormData(form);
  const email = String(fd.get("email") || "").trim();
  const password = String(fd.get("password") || "");
  const displayName = String(fd.get("displayName") || "").trim();
  const passwordConfirm = String(fd.get("passwordConfirm") || "");
  if (mode !== 'update' && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return say('Enter a valid email address.', true);
  if (mode === "signup" && displayName.length < 2) return say("Display name must be at least 2 characters.", true);
  if (mode === "signup" && password !== passwordConfirm) return say("The passwords do not match.", true);
  if (mode !== "reset" && mode !== "verify" && password.length < 10) return say("Use a password with at least 10 characters.", true);

  submit.disabled = true;
  submit.textContent = "Please wait…";
  say("");
  try {
    if (mode === "verify") {
      const token = String(fd.get("otp") || "").trim();
      if (!/^\\d{6}$/.test(token)) throw new Error("Enter the 6-digit code from your email.");
      const { data, error } = await client.auth.verifyOtp({ email, token, type: "email" });
      if (error) throw error;
      if (data.user) await ensureProfile(data.user);
      say("Email verified. Your account is ready.");
      setTimeout(close, 900);
    } else if (mode === 'update') {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      say('Password updated successfully.');
    } else if (mode === "signup") {
      const { data, error } = await client.auth.signUp({
        email, password,
        options: {
          data: { display_name: displayName },
          // Return verified users to this GitHub Pages app, not Supabase's default Site URL.
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (error) throw error;
      if (data.session?.user) {
        await ensureProfile(data.session.user, displayName);
        say("Account created. Your profile is ready.");
      } else {
        form.elements.email.value = email;
        setMode("verify");
        form.elements.email.value = email;
        say("A 6-digit verification code has been sent. Check your inbox and spam folder.");
      }
    } else if (mode === "login") {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user) await ensureProfile(data.user);
      say("Signed in successfully.");
    } else {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) throw error;
      say("If the address is registered, a password-reset email will arrive shortly.");
    }
    if (mode !== "verify") form.reset();
  } catch (error) {
    say(error.message || "Account request failed. Please try again.", true);
  } finally {
    submit.disabled = false;
    submit.textContent = mode === "signup" ? "Create account" : mode === "login" ? "Sign in" : mode === "update" ? "Update password" : mode === "verify" ? "Verify code" : "Send reset link";
  }
});

renderAccountState();
