import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MongoStore from "connect-mongo";
import { UserModel } from "../db/models";
import { handleValidation, sendMassDM, sendCustomMessage, lastMassDMResult } from "../bot/telegram";
import { validationSchema, massDmSchema, loginSchema, customMessageSchema } from "@shared/schema";

const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "0012345";
const SESSION_SECRET = process.env.SESSION_SECRET || "zhoolo-secret-key-change-in-production";
const MONGODB_URI = process.env.MONGODB_URI || "";

declare module 'express-session' {
  interface SessionData {
    isAuthenticated?: boolean;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware with optional MongoDB store
  const sessionConfig: any = {
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 1 day
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
  };

  // Only use MongoDB store if URI looks valid and doesn't contain placeholder values
  const isValidMongoURI = MONGODB_URI && 
    MONGODB_URI.startsWith('mongodb') && 
    !MONGODB_URI.includes('cluster0.rhb1p');
    
  if (isValidMongoURI) {
    try {
      sessionConfig.store = MongoStore.create({
        mongoUrl: MONGODB_URI,
        ttl: 24 * 60 * 60,
      });
      console.log('✅ Using MongoDB session store');
    } catch (error) {
      console.log('⚠️  Using in-memory session store (sessions will not persist)');
    }
  } else {
    console.log('⚠️  Using in-memory session store (sessions will not persist)');
  }

  app.use(session(sessionConfig));

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.session.isAuthenticated) {
      next();
    } else {
      res.status(401).json({ error: "Unauthorized" });
    }
  };

  // Login endpoint
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);

      if (username === ADMIN_USER && password === ADMIN_PASS) {
        req.session.isAuthenticated = true;
        res.json({ success: true });
      } else {
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // Logout endpoint
  app.post("/api/admin/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).json({ error: "Failed to logout" });
      } else {
        res.json({ success: true });
      }
    });
  });

  // Get all users
  app.get("/api/admin/users", requireAuth, async (req, res) => {
    try {
      const users = await UserModel.find({}).sort({ registeredAt: -1 });
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Get statistics
  app.get("/api/admin/statistics", requireAuth, async (req, res) => {
    try {
      const totalUsers = await UserModel.countDocuments({});
      const validatedAccounts = await UserModel.countDocuments({ validatedAccount: true });
      const validatedDeposits = await UserModel.countDocuments({ validatedDeposit: true });
      
      const successRate = totalUsers > 0 
        ? Math.round((validatedDeposits / totalUsers) * 100) 
        : 0;

      res.json({
        totalUsers,
        validatedAccounts,
        validatedDeposits,
        successRate,
        lastMassDM: lastMassDMResult,
      });
    } catch (error) {
      console.error("Error fetching statistics:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Validate screenshot
  app.post("/api/admin/validate", requireAuth, async (req, res) => {
    try {
      const { chatId, action, type } = validationSchema.parse(req.body);
      
      await handleValidation(chatId, action, type);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error validating:", error);
      res.status(500).json({ error: "Failed to validate" });
    }
  });

  // Send mass DM
  app.post("/api/admin/mass-dm", requireAuth, async (req, res) => {
    try {
      const { messageType, text, fileUrl, caption, buttonText, buttonUrl } = massDmSchema.parse(req.body);
      
      const result = await sendMassDM({
        messageText: messageType === 'text' ? text : undefined,
        photoUrl: messageType === 'photo' ? fileUrl : undefined,
        videoUrl: messageType === 'video' ? fileUrl : undefined,
        caption,
        buttonText,
        buttonUrl,
      });
      
      res.json(result);
    } catch (error) {
      console.error("Error sending mass DM:", error);
      res.status(500).json({ error: "Failed to send mass DM" });
    }
  });

  // Send custom message to specific user
  app.post("/api/admin/custom-message", requireAuth, async (req, res) => {
    try {
      const { chatId, message } = customMessageSchema.parse(req.body);
      
      await sendCustomMessage(chatId, message);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error sending custom message:", error);
      res.status(500).json({ error: "Failed to send custom message" });
    }
  });

  // Delete user
  app.delete("/api/admin/users/:chatId", requireAuth, async (req, res) => {
    try {
      const chatId = parseInt(req.params.chatId);
      
      if (isNaN(chatId)) {
        return res.status(400).json({ error: "Invalid chat ID" });
      }
      
      const result = await UserModel.deleteOne({ chatId });
      
      if (result.deletedCount === 0) {
        return res.status(404).json({ error: "User not found" });
      }
      
      res.json({ success: true, message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Clean failed DMs - delete users who failed to receive the last mass DM
  app.post("/api/admin/clean-failed-dms", requireAuth, async (req, res) => {
    try {
      if (!lastMassDMResult || lastMassDMResult.failedUserIds.length === 0) {
        return res.json({ success: true, message: "No failed DMs to clean", deletedCount: 0 });
      }
      
      const result = await UserModel.deleteMany({ 
        chatId: { $in: lastMassDMResult.failedUserIds } 
      });
      
      res.json({ 
        success: true, 
        message: `Deleted ${result.deletedCount} users who failed to receive mass DM`,
        deletedCount: result.deletedCount
      });
    } catch (error) {
      console.error("Error cleaning failed DMs:", error);
      res.status(500).json({ error: "Failed to clean failed DMs" });
    }
  });

  // Keep-alive endpoint for uptime monitoring (no auth required)
  app.get("/keep-alive", (req, res) => {
    res.json({ 
      status: "alive",
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  // Ping endpoint (alternative for uptime cron)
  app.get("/ping", (req, res) => {
    res.json({ ok: true });
  });

  // Telegram image proxy endpoint
  app.get("/api/telegram/image/:fileId(*)", requireAuth, async (req, res) => {
    try {
      const { fileId } = req.params;
      const BOT_TOKEN = process.env.BOT_TOKEN;
      
      if (!BOT_TOKEN) {
        return res.status(500).json({ error: "BOT_TOKEN not configured" });
      }

      const axios = await import('axios');
      
      // First, get the file path from Telegram using the file_id
      const getFileUrl = `https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileId}`;
      const fileInfoResponse = await axios.default.get(getFileUrl, { timeout: 10000 });
      
      if (!fileInfoResponse.data.ok) {
        console.error("Failed to get file path from Telegram:", fileInfoResponse.data);
        return res.status(404).json({ error: "File not found" });
      }
      
      const filePath = fileInfoResponse.data.result.file_path;
      
      // Now fetch the actual image using the file path
      const imageUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`;
      const response = await axios.default.get(imageUrl, { 
        responseType: 'arraybuffer',
        timeout: 10000
      });
      
      // Set appropriate content type
      const contentType = response.headers['content-type'] || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.send(Buffer.from(response.data));
    } catch (error) {
      console.error("Error fetching Telegram image:", error);
      res.status(500).json({ error: "Failed to fetch image" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
