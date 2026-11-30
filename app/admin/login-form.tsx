"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

const initialState: { error?: string } = {};

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);

  return (
    <section className="login-card">
      <div className="login-heart">♡</div>
      <span className="eyebrow">مساحة خاصة</span>
      <h1>أهلاً بيكي <em>تاني.</em></h1>
      <p>سجّلي دخولك عشان تديري المنتجات.</p>
      <form action={action} className="login-form">
        <label>
          البريد الإلكتروني
          <input
            autoComplete="username"
            autoFocus
            name="email"
            placeholder="name@example.com"
            required
            type="email"
          />
        </label>
        <label>
          كلمة المرور
          <input
            autoComplete="current-password"
            name="password"
            placeholder="••••••••••"
            required
            type="password"
          />
        </label>
        {state.error && <p className="login-error" role="alert">{state.error}</p>}
        <button className="admin-submit" disabled={pending} type="submit">
          {pending ? "لحظة واحدة..." : "دخول لوحة الإدارة"}
        </button>
      </form>
      <span className="login-footer">المتجر أحلى لما يتدار بحب ♡</span>
    </section>
  );
}
