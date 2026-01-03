import express from "express";
import { Bot, session, InlineKeyboard } from "grammy";
import { storage } from "./storage";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ---------------------
// ENV VARIABLES
// ---------------------
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const OWNER_ID = process.env.OWNER_ID || "8468885661";

// ---------------------
// Gemini AI Setup
// ---------------------
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// ---------------------
// Express server (for Render 24/7)
// ---------------------
const app = express();
const PORT = process.env.PORT || 10000;

app.get("/", (req, res) => res.send("🤖 Bot is alive!"));

app.listen(PORT, () => console.log(Server running on port ${PORT}));

// ---------------------
// Telegram Bot
// ---------------------
interface SessionData {
  step: 'idle' | 'awaiting_proof' | 'confirming_category' | 'admin_edit_setting' | 'admin_edit_button' | 'admin_add_admin' | 'admin_remove_admin' | 'admin_add_category' | 'admin_add_plan_name' | 'admin_add_plan_price' | 'admin_add_plan_link' | 'admin_edit_cat_reply_type' | 'admin_edit_cat_reply_content' | 'admin_edit_payment_link';
  selectedPlanId?: number;
  selectedCategoryId?: number;
  editKey?: string;
  tempCategoryId?: number;
  tempPlanName?: string;
  tempPlanPrice?: string;
  tempReplyType?: 'text' | 'button' | 'link';
  tempPhotoFileId?: string;
  chatCount: number;
}

export const bot = new Bot<any>(BOT_TOKEN, {
  client: { timeout: 30000 }
});

bot.use(session({ initial: (): SessionData => ({ step: 'idle', chatCount: 0 }) }));

// ---------------------
// User storage setup
// ---------------------
bot.use(async (ctx, next) => {
  if (ctx.from) {
    const tid = ctx.from.id.toString();
    storage.getUserByTelegramId(tid).then(user => {
      if (!user) {
        storage.createUser({
          telegramId: tid,
          username: ctx.from!.username || null,
          firstName: ctx.from!.first_name,
          lastName: ctx.from!.last_name || null,
          isAdmin: tid === OWNER_ID,
          isOwner: tid === OWNER_ID
        }).catch(console.error);
      }
    });
  }
  await next();
});

// ---------------------
// Helper functions
// ---------------------
const isAdmin = async (ctx: any) => {
  const u = await storage.getUserByTelegramId(ctx.from?.id.toString() || "");
  return u?.isAdmin || u?.isOwner;
};

const isOwner = async (ctx: any) => {
  const u = await storage.getUserByTelegramId(ctx.from?.id.toString() || "");
  return u?.isOwner || u?.telegramId === OWNER_ID;
};

// ---------------------
// Commands, callbacks, handlers
// ---------------------
// (Paste all your existing commands, callbackQueries, and message handlers here)
// Example:
bot.command("start", async (ctx) => {
  const welcome = await storage.getSetting("welcome_message");
  const cats = await storage.getCategories();
  const kb = new InlineKeyboard();
  cats.forEach(c => kb.text(c.name, cat_click:${c.id}).row());
  if (await isAdmin(ctx)) kb.text("🛠 Admin Panel", "admin_main").row();
  await ctx.reply(welcome?.value || "Welcome!", { reply_markup: kb, protect_content: true });
});

// ---------------------
// Start bot
// ---------------------
bot.start({
  drop_pending_updates: true
});

console.log("🤖 Bot is running 24x7 on Render!");