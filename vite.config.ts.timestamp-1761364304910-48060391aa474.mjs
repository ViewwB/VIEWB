// vite.config.ts
import { defineConfig } from "file:///app/code/node_modules/.pnpm/vite@5.4.20/node_modules/vite/dist/node/index.js";
import react from "file:///app/code/node_modules/.pnpm/@vitejs+plugin-react-swc@3.11.0_vite@5.4.20/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";

// server/index.ts
import "file:///app/code/node_modules/.pnpm/dotenv@16.6.1/node_modules/dotenv/config.js";
import express from "file:///app/code/node_modules/.pnpm/express@4.21.2/node_modules/express/index.js";
import cors from "file:///app/code/node_modules/.pnpm/cors@2.8.5/node_modules/cors/lib/index.js";

// server/routes/demo.ts
var handleDemo = (req, res) => {
  const response = {
    message: "Hello from Express server"
  };
  res.status(200).json(response);
};

// server/routes/auth.ts
var businesses = [];
var users = [];
var hashPassword = (password) => {
  return Buffer.from(password).toString("base64");
};
var verifyPassword = (password, hash) => {
  return Buffer.from(password).toString("base64") === hash;
};
var generateTokens = (user, business) => {
  const accessToken = Buffer.from(JSON.stringify({ userId: user.id, businessId: business.id })).toString("base64");
  const refreshToken = Buffer.from(JSON.stringify({ userId: user.id, type: "refresh" })).toString("base64");
  return { accessToken, refreshToken };
};
var handleSignup = (req, res) => {
  try {
    const signupData = req.body;
    if (!signupData.businessName || !signupData.ownerName || !signupData.email || !signupData.phone || !signupData.ownerPassword || !signupData.staffPassword) {
      return res.status(400).json({
        success: false,
        error: "All fields are required"
      });
    }
    const existingBusiness = businesses.find(
      (b) => b.name.toLowerCase() === signupData.businessName.toLowerCase() || b.ownerEmail.toLowerCase() === signupData.email.toLowerCase()
    );
    if (existingBusiness) {
      return res.status(400).json({
        success: false,
        error: "Business name or email already exists"
      });
    }
    const businessId = `biz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const business = {
      id: businessId,
      name: signupData.businessName,
      type: signupData.businessType,
      ownerName: signupData.ownerName,
      ownerEmail: signupData.email,
      ownerPhone: signupData.phone,
      ownerPassword: hashPassword(signupData.ownerPassword),
      staffPassword: hashPassword(signupData.staffPassword),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      settings: {
        offlineMode: ["retailer", "service"].includes(signupData.businessType),
        aiAssistantEnabled: false,
        theme: "light",
        currency: "USD",
        timeZone: "UTC",
        language: "en"
      }
    };
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const user = {
      id: userId,
      name: signupData.ownerName,
      email: signupData.email,
      phone: signupData.phone,
      role: "owner",
      businessId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastActive: (/* @__PURE__ */ new Date()).toISOString()
    };
    businesses.push(business);
    users.push(user);
    const tokens = generateTokens(user, business);
    const response = {
      success: true,
      user,
      business,
      tokens
    };
    res.status(201).json(response);
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
};
var handleOwnerSignin = (req, res) => {
  try {
    const signinData = req.body;
    if (!signinData.email || !signinData.ownerPassword) {
      return res.status(400).json({
        success: false,
        error: "Email and password are required"
      });
    }
    const business = businesses.find(
      (b) => b.ownerEmail.toLowerCase() === signinData.email.toLowerCase()
    );
    if (!business) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password"
      });
    }
    if (!verifyPassword(signinData.ownerPassword, business.ownerPassword)) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password"
      });
    }
    const user = users.find((u) => u.businessId === business.id && u.role === "owner");
    if (!user) {
      return res.status(500).json({
        success: false,
        error: "Owner user not found"
      });
    }
    user.lastActive = (/* @__PURE__ */ new Date()).toISOString();
    const tokens = generateTokens(user, business);
    const response = {
      success: true,
      user,
      business,
      tokens
    };
    res.status(200).json(response);
  } catch (error) {
    console.error("Owner signin error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
};
var handleStaffSignin = (req, res) => {
  try {
    const signinData = req.body;
    if (!signinData.name || !signinData.businessName || !signinData.staffPassword || !signinData.email || !signinData.phone || !signinData.role) {
      return res.status(400).json({
        success: false,
        error: "All fields are required"
      });
    }
    const business = businesses.find(
      (b) => b.name.toLowerCase() === signinData.businessName.toLowerCase()
    );
    if (!business) {
      return res.status(401).json({
        success: false,
        error: "Business not found or invalid credentials"
      });
    }
    if (!verifyPassword(signinData.staffPassword, business.staffPassword)) {
      return res.status(401).json({
        success: false,
        error: "Invalid staff password"
      });
    }
    let user = users.find(
      (u) => u.businessId === business.id && u.email.toLowerCase() === signinData.email.toLowerCase()
    );
    if (!user) {
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      user = {
        id: userId,
        name: signinData.name,
        email: signinData.email,
        phone: signinData.phone,
        role: signinData.role,
        businessId: business.id,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        lastActive: (/* @__PURE__ */ new Date()).toISOString()
      };
      users.push(user);
    } else {
      user.name = signinData.name;
      user.phone = signinData.phone;
      user.role = signinData.role;
      user.lastActive = (/* @__PURE__ */ new Date()).toISOString();
    }
    const tokens = generateTokens(user, business);
    const response = {
      success: true,
      user,
      business,
      tokens
    };
    res.status(200).json(response);
  } catch (error) {
    console.error("Staff signin error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
};

// server/routes/notifications.ts
var notifications = [];
var postNotification = (req, res) => {
  const { type, title, message, link } = req.body || {};
  if (!type || !title || !message) {
    return res.status(400).json({ error: "type, title and message are required" });
  }
  const id = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const item = {
    id,
    type,
    title,
    message,
    link,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    read: false
  };
  notifications.unshift(item);
  res.json(item);
};
var getNotifications = (req, res) => {
  const unread = req.query.unread === "true";
  const list = unread ? notifications.filter((n) => !n.read) : notifications;
  res.json(list);
};
var patchNotification = (req, res) => {
  const { id } = req.params;
  const { read } = req.body || {};
  const idx = notifications.findIndex((n) => n.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  if (typeof read === "boolean") notifications[idx].read = read;
  res.json(notifications[idx]);
};
var markAllRead = (_req, res) => {
  notifications.forEach((n) => n.read = true);
  res.json({ success: true });
};

// server/index.ts
function createServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });
  app.get("/api/demo", handleDemo);
  app.post("/api/auth/signup", handleSignup);
  app.post("/api/auth/owner-signin", handleOwnerSignin);
  app.post("/api/auth/staff-signin", handleStaffSignin);
  app.post("/api/notifications/mark-all-read", markAllRead);
  app.post("/api/notifications", postNotification);
  app.get("/api/notifications", getNotifications);
  app.patch("/api/notifications/:id", patchNotification);
  return app;
}

// vite.config.ts
var __vite_injected_original_dirname = "/app/code";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    fs: {
      allow: ["./client", "./shared", "."],
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "server/**"]
    }
  },
  build: {
    outDir: "dist/spa"
  },
  plugins: [react(), expressPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./client"),
      "@shared": path.resolve(__vite_injected_original_dirname, "./shared")
    }
  }
}));
function expressPlugin() {
  return {
    name: "express-plugin",
    apply: "serve",
    // Only apply during development (serve mode)
    configureServer(server) {
      const app = createServer();
      server.middlewares.use(app);
    }
  };
}
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAic2VydmVyL2luZGV4LnRzIiwgInNlcnZlci9yb3V0ZXMvZGVtby50cyIsICJzZXJ2ZXIvcm91dGVzL2F1dGgudHMiLCAic2VydmVyL3JvdXRlcy9ub3RpZmljYXRpb25zLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL2FwcC9jb2RlXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvYXBwL2NvZGUvdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL2FwcC9jb2RlL3ZpdGUuY29uZmlnLnRzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnLCBQbHVnaW4gfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHJlYWN0IGZyb20gXCJAdml0ZWpzL3BsdWdpbi1yZWFjdC1zd2NcIjtcbmltcG9ydCBwYXRoIGZyb20gXCJwYXRoXCI7XG5pbXBvcnQgeyBjcmVhdGVTZXJ2ZXIgfSBmcm9tIFwiLi9zZXJ2ZXJcIjtcblxuLy8gaHR0cHM6Ly92aXRlanMuZGV2L2NvbmZpZy9cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoeyBtb2RlIH0pID0+ICh7XG4gIHNlcnZlcjoge1xuICAgIGhvc3Q6IFwiOjpcIixcbiAgICBwb3J0OiA4MDgwLFxuICAgIGZzOiB7XG4gICAgICBhbGxvdzogW1wiLi9jbGllbnRcIiwgXCIuL3NoYXJlZFwiLCBcIi5cIl0sXG4gICAgICBkZW55OiBbXCIuZW52XCIsIFwiLmVudi4qXCIsIFwiKi57Y3J0LHBlbX1cIiwgXCIqKi8uZ2l0LyoqXCIsIFwic2VydmVyLyoqXCJdLFxuICAgIH0sXG4gIH0sXG4gIGJ1aWxkOiB7XG4gICAgb3V0RGlyOiBcImRpc3Qvc3BhXCIsXG4gIH0sXG4gIHBsdWdpbnM6IFtyZWFjdCgpLCBleHByZXNzUGx1Z2luKCldLFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgIFwiQFwiOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCBcIi4vY2xpZW50XCIpLFxuICAgICAgXCJAc2hhcmVkXCI6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsIFwiLi9zaGFyZWRcIiksXG4gICAgfSxcbiAgfSxcbn0pKTtcblxuZnVuY3Rpb24gZXhwcmVzc1BsdWdpbigpOiBQbHVnaW4ge1xuICByZXR1cm4ge1xuICAgIG5hbWU6IFwiZXhwcmVzcy1wbHVnaW5cIixcbiAgICBhcHBseTogXCJzZXJ2ZVwiLCAvLyBPbmx5IGFwcGx5IGR1cmluZyBkZXZlbG9wbWVudCAoc2VydmUgbW9kZSlcbiAgICBjb25maWd1cmVTZXJ2ZXIoc2VydmVyKSB7XG4gICAgICBjb25zdCBhcHAgPSBjcmVhdGVTZXJ2ZXIoKTtcblxuICAgICAgLy8gQWRkIEV4cHJlc3MgYXBwIGFzIG1pZGRsZXdhcmUgdG8gVml0ZSBkZXYgc2VydmVyXG4gICAgICBzZXJ2ZXIubWlkZGxld2FyZXMudXNlKGFwcCk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL2FwcC9jb2RlL3NlcnZlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL2FwcC9jb2RlL3NlcnZlci9pbmRleC50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vYXBwL2NvZGUvc2VydmVyL2luZGV4LnRzXCI7aW1wb3J0IFwiZG90ZW52L2NvbmZpZ1wiO1xuaW1wb3J0IGV4cHJlc3MgZnJvbSBcImV4cHJlc3NcIjtcbmltcG9ydCBjb3JzIGZyb20gXCJjb3JzXCI7XG5pbXBvcnQgeyBoYW5kbGVEZW1vIH0gZnJvbSBcIi4vcm91dGVzL2RlbW9cIjtcbmltcG9ydCB7IGhhbmRsZVNpZ251cCwgaGFuZGxlT3duZXJTaWduaW4sIGhhbmRsZVN0YWZmU2lnbmluIH0gZnJvbSBcIi4vcm91dGVzL2F1dGhcIjtcbmltcG9ydCB7IGdldE5vdGlmaWNhdGlvbnMsIHBvc3ROb3RpZmljYXRpb24sIHBhdGNoTm90aWZpY2F0aW9uLCBtYXJrQWxsUmVhZCB9IGZyb20gXCIuL3JvdXRlcy9ub3RpZmljYXRpb25zXCI7XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVTZXJ2ZXIoKSB7XG4gIGNvbnN0IGFwcCA9IGV4cHJlc3MoKTtcblxuICAvLyBNaWRkbGV3YXJlXG4gIGFwcC51c2UoY29ycygpKTtcbiAgYXBwLnVzZShleHByZXNzLmpzb24oKSk7XG4gIGFwcC51c2UoZXhwcmVzcy51cmxlbmNvZGVkKHsgZXh0ZW5kZWQ6IHRydWUgfSkpO1xuXG4gIC8vIEV4YW1wbGUgQVBJIHJvdXRlc1xuICBhcHAuZ2V0KFwiL2FwaS9waW5nXCIsIChfcmVxLCByZXMpID0+IHtcbiAgICBjb25zdCBwaW5nID0gcHJvY2Vzcy5lbnYuUElOR19NRVNTQUdFID8/IFwicGluZ1wiO1xuICAgIHJlcy5qc29uKHsgbWVzc2FnZTogcGluZyB9KTtcbiAgfSk7XG5cbiAgYXBwLmdldChcIi9hcGkvZGVtb1wiLCBoYW5kbGVEZW1vKTtcblxuICAvLyBBdXRoZW50aWNhdGlvbiByb3V0ZXNcbiAgYXBwLnBvc3QoXCIvYXBpL2F1dGgvc2lnbnVwXCIsIGhhbmRsZVNpZ251cCk7XG4gIGFwcC5wb3N0KFwiL2FwaS9hdXRoL293bmVyLXNpZ25pblwiLCBoYW5kbGVPd25lclNpZ25pbik7XG4gIGFwcC5wb3N0KFwiL2FwaS9hdXRoL3N0YWZmLXNpZ25pblwiLCBoYW5kbGVTdGFmZlNpZ25pbik7XG5cbiAgLy8gTm90aWZpY2F0aW9ucyBBUElcbiAgYXBwLnBvc3QoXCIvYXBpL25vdGlmaWNhdGlvbnMvbWFyay1hbGwtcmVhZFwiLCBtYXJrQWxsUmVhZCk7XG4gIGFwcC5wb3N0KFwiL2FwaS9ub3RpZmljYXRpb25zXCIsIHBvc3ROb3RpZmljYXRpb24pO1xuICBhcHAuZ2V0KFwiL2FwaS9ub3RpZmljYXRpb25zXCIsIGdldE5vdGlmaWNhdGlvbnMpO1xuICBhcHAucGF0Y2goXCIvYXBpL25vdGlmaWNhdGlvbnMvOmlkXCIsIHBhdGNoTm90aWZpY2F0aW9uKTtcblxuICByZXR1cm4gYXBwO1xufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvZGVtby50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9kZW1vLnRzXCI7aW1wb3J0IHsgUmVxdWVzdEhhbmRsZXIgfSBmcm9tIFwiZXhwcmVzc1wiO1xuaW1wb3J0IHsgRGVtb1Jlc3BvbnNlIH0gZnJvbSBcIkBzaGFyZWQvYXBpXCI7XG5cbmV4cG9ydCBjb25zdCBoYW5kbGVEZW1vOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICBjb25zdCByZXNwb25zZTogRGVtb1Jlc3BvbnNlID0ge1xuICAgIG1lc3NhZ2U6IFwiSGVsbG8gZnJvbSBFeHByZXNzIHNlcnZlclwiLFxuICB9O1xuICByZXMuc3RhdHVzKDIwMCkuanNvbihyZXNwb25zZSk7XG59O1xuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvYXV0aC50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9hdXRoLnRzXCI7aW1wb3J0IHsgUmVxdWVzdEhhbmRsZXIgfSBmcm9tIFwiZXhwcmVzc1wiO1xuaW1wb3J0IHtcbiAgU2lnbnVwUmVxdWVzdCxcbiAgU2lnbnVwUmVzcG9uc2UsXG4gIFN0YWZmU2lnbmluUmVxdWVzdCxcbiAgT3duZXJTaWduaW5SZXF1ZXN0LFxuICBTaWduaW5SZXNwb25zZSxcbiAgQXBpUmVzcG9uc2UsXG4gIFVzZXIsXG4gIEJ1c2luZXNzLFxuICBCdXNpbmVzc1R5cGUsXG4gIFVzZXJSb2xlXG59IGZyb20gXCJAc2hhcmVkL2FwaVwiO1xuXG4vLyBNb2NrIGRhdGFiYXNlIC0gSW4gcHJvZHVjdGlvbiwgdGhpcyB3b3VsZCBiZSByZXBsYWNlZCB3aXRoIGFjdHVhbCBkYXRhYmFzZSBvcGVyYXRpb25zXG5jb25zdCBidXNpbmVzc2VzOiBCdXNpbmVzc1tdID0gW107XG5jb25zdCB1c2VyczogVXNlcltdID0gW107XG5cbi8vIEhlbHBlciBmdW5jdGlvbnMgZm9yIHBhc3N3b3JkIGhhc2hpbmcgKGluIHByb2R1Y3Rpb24sIHVzZSBiY3J5cHQpXG5jb25zdCBoYXNoUGFzc3dvcmQgPSAocGFzc3dvcmQ6IHN0cmluZyk6IHN0cmluZyA9PiB7XG4gIC8vIFRoaXMgaXMgYSBtb2NrIGltcGxlbWVudGF0aW9uIC0gdXNlIHByb3BlciBiY3J5cHQgaW4gcHJvZHVjdGlvblxuICByZXR1cm4gQnVmZmVyLmZyb20ocGFzc3dvcmQpLnRvU3RyaW5nKCdiYXNlNjQnKTtcbn07XG5cbmNvbnN0IHZlcmlmeVBhc3N3b3JkID0gKHBhc3N3b3JkOiBzdHJpbmcsIGhhc2g6IHN0cmluZyk6IGJvb2xlYW4gPT4ge1xuICAvLyBUaGlzIGlzIGEgbW9jayBpbXBsZW1lbnRhdGlvbiAtIHVzZSBwcm9wZXIgYmNyeXB0IGluIHByb2R1Y3Rpb25cbiAgcmV0dXJuIEJ1ZmZlci5mcm9tKHBhc3N3b3JkKS50b1N0cmluZygnYmFzZTY0JykgPT09IGhhc2g7XG59O1xuXG4vLyBIZWxwZXIgZnVuY3Rpb24gdG8gZ2VuZXJhdGUgSldUIHRva2VucyAoaW4gcHJvZHVjdGlvbiwgdXNlIHByb3BlciBKV1QgbGlicmFyeSlcbmNvbnN0IGdlbmVyYXRlVG9rZW5zID0gKHVzZXI6IFVzZXIsIGJ1c2luZXNzOiBCdXNpbmVzcykgPT4ge1xuICAvLyBUaGlzIGlzIGEgbW9jayBpbXBsZW1lbnRhdGlvbiAtIHVzZSBwcm9wZXIgSldUIGluIHByb2R1Y3Rpb25cbiAgY29uc3QgYWNjZXNzVG9rZW4gPSBCdWZmZXIuZnJvbShKU09OLnN0cmluZ2lmeSh7IHVzZXJJZDogdXNlci5pZCwgYnVzaW5lc3NJZDogYnVzaW5lc3MuaWQgfSkpLnRvU3RyaW5nKCdiYXNlNjQnKTtcbiAgY29uc3QgcmVmcmVzaFRva2VuID0gQnVmZmVyLmZyb20oSlNPTi5zdHJpbmdpZnkoeyB1c2VySWQ6IHVzZXIuaWQsIHR5cGU6ICdyZWZyZXNoJyB9KSkudG9TdHJpbmcoJ2Jhc2U2NCcpO1xuICBcbiAgcmV0dXJuIHsgYWNjZXNzVG9rZW4sIHJlZnJlc2hUb2tlbiB9O1xufTtcblxuLy8gQnVzaW5lc3MgT3duZXIgU2lnbnVwXG5leHBvcnQgY29uc3QgaGFuZGxlU2lnbnVwOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHNpZ251cERhdGE6IFNpZ251cFJlcXVlc3QgPSByZXEuYm9keTtcblxuICAgIC8vIFZhbGlkYXRlIHJlcXVpcmVkIGZpZWxkc1xuICAgIGlmICghc2lnbnVwRGF0YS5idXNpbmVzc05hbWUgfHwgIXNpZ251cERhdGEub3duZXJOYW1lIHx8ICFzaWdudXBEYXRhLmVtYWlsIHx8IFxuICAgICAgICAhc2lnbnVwRGF0YS5waG9uZSB8fCAhc2lnbnVwRGF0YS5vd25lclBhc3N3b3JkIHx8ICFzaWdudXBEYXRhLnN0YWZmUGFzc3dvcmQpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMCkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0FsbCBmaWVsZHMgYXJlIHJlcXVpcmVkJ1xuICAgICAgfSBhcyBBcGlSZXNwb25zZTxudWxsPik7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYnVzaW5lc3MgYWxyZWFkeSBleGlzdHNcbiAgICBjb25zdCBleGlzdGluZ0J1c2luZXNzID0gYnVzaW5lc3Nlcy5maW5kKGIgPT4gXG4gICAgICBiLm5hbWUudG9Mb3dlckNhc2UoKSA9PT0gc2lnbnVwRGF0YS5idXNpbmVzc05hbWUudG9Mb3dlckNhc2UoKSB8fFxuICAgICAgYi5vd25lckVtYWlsLnRvTG93ZXJDYXNlKCkgPT09IHNpZ251cERhdGEuZW1haWwudG9Mb3dlckNhc2UoKVxuICAgICk7XG5cbiAgICBpZiAoZXhpc3RpbmdCdXNpbmVzcykge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAwKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnQnVzaW5lc3MgbmFtZSBvciBlbWFpbCBhbHJlYWR5IGV4aXN0cydcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIENyZWF0ZSBidXNpbmVzc1xuICAgIGNvbnN0IGJ1c2luZXNzSWQgPSBgYml6XyR7RGF0ZS5ub3coKX1fJHtNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zdWJzdHIoMiwgOSl9YDtcbiAgICBjb25zdCBidXNpbmVzczogQnVzaW5lc3MgPSB7XG4gICAgICBpZDogYnVzaW5lc3NJZCxcbiAgICAgIG5hbWU6IHNpZ251cERhdGEuYnVzaW5lc3NOYW1lLFxuICAgICAgdHlwZTogc2lnbnVwRGF0YS5idXNpbmVzc1R5cGUsXG4gICAgICBvd25lck5hbWU6IHNpZ251cERhdGEub3duZXJOYW1lLFxuICAgICAgb3duZXJFbWFpbDogc2lnbnVwRGF0YS5lbWFpbCxcbiAgICAgIG93bmVyUGhvbmU6IHNpZ251cERhdGEucGhvbmUsXG4gICAgICBvd25lclBhc3N3b3JkOiBoYXNoUGFzc3dvcmQoc2lnbnVwRGF0YS5vd25lclBhc3N3b3JkKSxcbiAgICAgIHN0YWZmUGFzc3dvcmQ6IGhhc2hQYXNzd29yZChzaWdudXBEYXRhLnN0YWZmUGFzc3dvcmQpLFxuICAgICAgY3JlYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICBzZXR0aW5nczoge1xuICAgICAgICBvZmZsaW5lTW9kZTogWydyZXRhaWxlcicsICdzZXJ2aWNlJ10uaW5jbHVkZXMoc2lnbnVwRGF0YS5idXNpbmVzc1R5cGUpLFxuICAgICAgICBhaUFzc2lzdGFudEVuYWJsZWQ6IGZhbHNlLFxuICAgICAgICB0aGVtZTogJ2xpZ2h0JyxcbiAgICAgICAgY3VycmVuY3k6ICdVU0QnLFxuICAgICAgICB0aW1lWm9uZTogJ1VUQycsXG4gICAgICAgIGxhbmd1YWdlOiAnZW4nXG4gICAgICB9XG4gICAgfTtcblxuICAgIC8vIENyZWF0ZSBvd25lciB1c2VyXG4gICAgY29uc3QgdXNlcklkID0gYHVzZXJfJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnN1YnN0cigyLCA5KX1gO1xuICAgIGNvbnN0IHVzZXI6IFVzZXIgPSB7XG4gICAgICBpZDogdXNlcklkLFxuICAgICAgbmFtZTogc2lnbnVwRGF0YS5vd25lck5hbWUsXG4gICAgICBlbWFpbDogc2lnbnVwRGF0YS5lbWFpbCxcbiAgICAgIHBob25lOiBzaWdudXBEYXRhLnBob25lLFxuICAgICAgcm9sZTogJ293bmVyJyxcbiAgICAgIGJ1c2luZXNzSWQ6IGJ1c2luZXNzSWQsXG4gICAgICBjcmVhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgIGxhc3RBY3RpdmU6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKVxuICAgIH07XG5cbiAgICAvLyBTYXZlIHRvIG1vY2sgZGF0YWJhc2VcbiAgICBidXNpbmVzc2VzLnB1c2goYnVzaW5lc3MpO1xuICAgIHVzZXJzLnB1c2godXNlcik7XG5cbiAgICAvLyBHZW5lcmF0ZSB0b2tlbnNcbiAgICBjb25zdCB0b2tlbnMgPSBnZW5lcmF0ZVRva2Vucyh1c2VyLCBidXNpbmVzcyk7XG5cbiAgICBjb25zdCByZXNwb25zZTogU2lnbnVwUmVzcG9uc2UgPSB7XG4gICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgdXNlcixcbiAgICAgIGJ1c2luZXNzLFxuICAgICAgdG9rZW5zXG4gICAgfTtcblxuICAgIHJlcy5zdGF0dXMoMjAxKS5qc29uKHJlc3BvbnNlKTtcbiAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICBjb25zb2xlLmVycm9yKCdTaWdudXAgZXJyb3I6JywgZXJyb3IpO1xuICAgIHJlcy5zdGF0dXMoNTAwKS5qc29uKHtcbiAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgZXJyb3I6ICdJbnRlcm5hbCBzZXJ2ZXIgZXJyb3InXG4gICAgfSBhcyBBcGlSZXNwb25zZTxudWxsPik7XG4gIH1cbn07XG5cbi8vIE93bmVyIFNpZ25pblxuZXhwb3J0IGNvbnN0IGhhbmRsZU93bmVyU2lnbmluOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHNpZ25pbkRhdGE6IE93bmVyU2lnbmluUmVxdWVzdCA9IHJlcS5ib2R5O1xuXG4gICAgLy8gVmFsaWRhdGUgcmVxdWlyZWQgZmllbGRzXG4gICAgaWYgKCFzaWduaW5EYXRhLmVtYWlsIHx8ICFzaWduaW5EYXRhLm93bmVyUGFzc3dvcmQpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMCkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0VtYWlsIGFuZCBwYXNzd29yZCBhcmUgcmVxdWlyZWQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBGaW5kIGJ1c2luZXNzIGJ5IG93bmVyIGVtYWlsXG4gICAgY29uc3QgYnVzaW5lc3MgPSBidXNpbmVzc2VzLmZpbmQoYiA9PiBcbiAgICAgIGIub3duZXJFbWFpbC50b0xvd2VyQ2FzZSgpID09PSBzaWduaW5EYXRhLmVtYWlsLnRvTG93ZXJDYXNlKClcbiAgICApO1xuXG4gICAgaWYgKCFidXNpbmVzcykge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAxKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnSW52YWxpZCBlbWFpbCBvciBwYXNzd29yZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIFZlcmlmeSBvd25lciBwYXNzd29yZFxuICAgIGlmICghdmVyaWZ5UGFzc3dvcmQoc2lnbmluRGF0YS5vd25lclBhc3N3b3JkLCBidXNpbmVzcy5vd25lclBhc3N3b3JkKSkge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAxKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnSW52YWxpZCBlbWFpbCBvciBwYXNzd29yZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIEZpbmQgb3duZXIgdXNlclxuICAgIGNvbnN0IHVzZXIgPSB1c2Vycy5maW5kKHUgPT4gdS5idXNpbmVzc0lkID09PSBidXNpbmVzcy5pZCAmJiB1LnJvbGUgPT09ICdvd25lcicpO1xuXG4gICAgaWYgKCF1c2VyKSB7XG4gICAgICByZXR1cm4gcmVzLnN0YXR1cyg1MDApLmpzb24oe1xuICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdPd25lciB1c2VyIG5vdCBmb3VuZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBsYXN0IGFjdGl2ZVxuICAgIHVzZXIubGFzdEFjdGl2ZSA9IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKTtcblxuICAgIC8vIEdlbmVyYXRlIHRva2Vuc1xuICAgIGNvbnN0IHRva2VucyA9IGdlbmVyYXRlVG9rZW5zKHVzZXIsIGJ1c2luZXNzKTtcblxuICAgIGNvbnN0IHJlc3BvbnNlOiBTaWduaW5SZXNwb25zZSA9IHtcbiAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICB1c2VyLFxuICAgICAgYnVzaW5lc3MsXG4gICAgICB0b2tlbnNcbiAgICB9O1xuXG4gICAgcmVzLnN0YXR1cygyMDApLmpzb24ocmVzcG9uc2UpO1xuICB9IGNhdGNoIChlcnJvcikge1xuICAgIGNvbnNvbGUuZXJyb3IoJ093bmVyIHNpZ25pbiBlcnJvcjonLCBlcnJvcik7XG4gICAgcmVzLnN0YXR1cyg1MDApLmpzb24oe1xuICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICBlcnJvcjogJ0ludGVybmFsIHNlcnZlciBlcnJvcidcbiAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgfVxufTtcblxuLy8gU3RhZmYgU2lnbmluXG5leHBvcnQgY29uc3QgaGFuZGxlU3RhZmZTaWduaW46IFJlcXVlc3RIYW5kbGVyID0gKHJlcSwgcmVzKSA9PiB7XG4gIHRyeSB7XG4gICAgY29uc3Qgc2lnbmluRGF0YTogU3RhZmZTaWduaW5SZXF1ZXN0ID0gcmVxLmJvZHk7XG5cbiAgICAvLyBWYWxpZGF0ZSByZXF1aXJlZCBmaWVsZHNcbiAgICBpZiAoIXNpZ25pbkRhdGEubmFtZSB8fCAhc2lnbmluRGF0YS5idXNpbmVzc05hbWUgfHwgIXNpZ25pbkRhdGEuc3RhZmZQYXNzd29yZCB8fFxuICAgICAgICAhc2lnbmluRGF0YS5lbWFpbCB8fCAhc2lnbmluRGF0YS5waG9uZSB8fCAhc2lnbmluRGF0YS5yb2xlKSB7XG4gICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDApLmpzb24oe1xuICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdBbGwgZmllbGRzIGFyZSByZXF1aXJlZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIEZpbmQgYnVzaW5lc3MgYnkgbmFtZVxuICAgIGNvbnN0IGJ1c2luZXNzID0gYnVzaW5lc3Nlcy5maW5kKGIgPT4gXG4gICAgICBiLm5hbWUudG9Mb3dlckNhc2UoKSA9PT0gc2lnbmluRGF0YS5idXNpbmVzc05hbWUudG9Mb3dlckNhc2UoKVxuICAgICk7XG5cbiAgICBpZiAoIWJ1c2luZXNzKSB7XG4gICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDEpLmpzb24oe1xuICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdCdXNpbmVzcyBub3QgZm91bmQgb3IgaW52YWxpZCBjcmVkZW50aWFscydcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIFZlcmlmeSBzdGFmZiBwYXNzd29yZFxuICAgIGlmICghdmVyaWZ5UGFzc3dvcmQoc2lnbmluRGF0YS5zdGFmZlBhc3N3b3JkLCBidXNpbmVzcy5zdGFmZlBhc3N3b3JkKSkge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAxKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnSW52YWxpZCBzdGFmZiBwYXNzd29yZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHN0YWZmIHVzZXIgYWxyZWFkeSBleGlzdHNcbiAgICBsZXQgdXNlciA9IHVzZXJzLmZpbmQodSA9PiBcbiAgICAgIHUuYnVzaW5lc3NJZCA9PT0gYnVzaW5lc3MuaWQgJiYgXG4gICAgICB1LmVtYWlsLnRvTG93ZXJDYXNlKCkgPT09IHNpZ25pbkRhdGEuZW1haWwudG9Mb3dlckNhc2UoKVxuICAgICk7XG5cbiAgICBpZiAoIXVzZXIpIHtcbiAgICAgIC8vIENyZWF0ZSBuZXcgc3RhZmYgdXNlclxuICAgICAgY29uc3QgdXNlcklkID0gYHVzZXJfJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnN1YnN0cigyLCA5KX1gO1xuICAgICAgdXNlciA9IHtcbiAgICAgICAgaWQ6IHVzZXJJZCxcbiAgICAgICAgbmFtZTogc2lnbmluRGF0YS5uYW1lLFxuICAgICAgICBlbWFpbDogc2lnbmluRGF0YS5lbWFpbCxcbiAgICAgICAgcGhvbmU6IHNpZ25pbkRhdGEucGhvbmUsXG4gICAgICAgIHJvbGU6IHNpZ25pbkRhdGEucm9sZSxcbiAgICAgICAgYnVzaW5lc3NJZDogYnVzaW5lc3MuaWQsXG4gICAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICBsYXN0QWN0aXZlOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICAgIH07XG4gICAgICB1c2Vycy5wdXNoKHVzZXIpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVcGRhdGUgZXhpc3RpbmcgdXNlciBpbmZvcm1hdGlvblxuICAgICAgdXNlci5uYW1lID0gc2lnbmluRGF0YS5uYW1lO1xuICAgICAgdXNlci5waG9uZSA9IHNpZ25pbkRhdGEucGhvbmU7XG4gICAgICB1c2VyLnJvbGUgPSBzaWduaW5EYXRhLnJvbGU7XG4gICAgICB1c2VyLmxhc3RBY3RpdmUgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCk7XG4gICAgfVxuXG4gICAgLy8gR2VuZXJhdGUgdG9rZW5zXG4gICAgY29uc3QgdG9rZW5zID0gZ2VuZXJhdGVUb2tlbnModXNlciwgYnVzaW5lc3MpO1xuXG4gICAgY29uc3QgcmVzcG9uc2U6IFNpZ25pblJlc3BvbnNlID0ge1xuICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgIHVzZXIsXG4gICAgICBidXNpbmVzcyxcbiAgICAgIHRva2Vuc1xuICAgIH07XG5cbiAgICByZXMuc3RhdHVzKDIwMCkuanNvbihyZXNwb25zZSk7XG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgY29uc29sZS5lcnJvcignU3RhZmYgc2lnbmluIGVycm9yOicsIGVycm9yKTtcbiAgICByZXMuc3RhdHVzKDUwMCkuanNvbih7XG4gICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgIGVycm9yOiAnSW50ZXJuYWwgc2VydmVyIGVycm9yJ1xuICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICB9XG59O1xuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvbm90aWZpY2F0aW9ucy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9ub3RpZmljYXRpb25zLnRzXCI7aW1wb3J0IHsgUmVxdWVzdEhhbmRsZXIgfSBmcm9tIFwiZXhwcmVzc1wiO1xuXG5pbnRlcmZhY2UgQXBwTm90aWZpY2F0aW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgdHlwZTogXCJwcm9kdWN0aW9uXCIgfCBcImludmVudG9yeVwiIHwgXCJyZWNpcGVcIiB8IFwiaW5mb1wiO1xuICB0aXRsZTogc3RyaW5nO1xuICBtZXNzYWdlOiBzdHJpbmc7XG4gIGxpbms/OiBzdHJpbmc7XG4gIGNyZWF0ZWRBdDogc3RyaW5nO1xuICByZWFkOiBib29sZWFuO1xufVxuXG5jb25zdCBub3RpZmljYXRpb25zOiBBcHBOb3RpZmljYXRpb25bXSA9IFtdO1xuXG5leHBvcnQgY29uc3QgcG9zdE5vdGlmaWNhdGlvbjogUmVxdWVzdEhhbmRsZXIgPSAocmVxLCByZXMpID0+IHtcbiAgY29uc3QgeyB0eXBlLCB0aXRsZSwgbWVzc2FnZSwgbGluayB9ID0gcmVxLmJvZHkgfHwge307XG4gIGlmICghdHlwZSB8fCAhdGl0bGUgfHwgIW1lc3NhZ2UpIHtcbiAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDApLmpzb24oeyBlcnJvcjogXCJ0eXBlLCB0aXRsZSBhbmQgbWVzc2FnZSBhcmUgcmVxdWlyZWRcIiB9KTtcbiAgfVxuICBjb25zdCBpZCA9IGAke0RhdGUubm93KCl9XyR7TWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc2xpY2UoMil9YDtcbiAgY29uc3QgaXRlbTogQXBwTm90aWZpY2F0aW9uID0ge1xuICAgIGlkLFxuICAgIHR5cGUsXG4gICAgdGl0bGUsXG4gICAgbWVzc2FnZSxcbiAgICBsaW5rLFxuICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgIHJlYWQ6IGZhbHNlLFxuICB9O1xuICBub3RpZmljYXRpb25zLnVuc2hpZnQoaXRlbSk7XG4gIHJlcy5qc29uKGl0ZW0pO1xufTtcblxuZXhwb3J0IGNvbnN0IGdldE5vdGlmaWNhdGlvbnM6IFJlcXVlc3RIYW5kbGVyID0gKHJlcSwgcmVzKSA9PiB7XG4gIGNvbnN0IHVucmVhZCA9IHJlcS5xdWVyeS51bnJlYWQgPT09IFwidHJ1ZVwiO1xuICBjb25zdCBsaXN0ID0gdW5yZWFkID8gbm90aWZpY2F0aW9ucy5maWx0ZXIoKG4pID0+ICFuLnJlYWQpIDogbm90aWZpY2F0aW9ucztcbiAgcmVzLmpzb24obGlzdCk7XG59O1xuXG5leHBvcnQgY29uc3QgcGF0Y2hOb3RpZmljYXRpb246IFJlcXVlc3RIYW5kbGVyID0gKHJlcSwgcmVzKSA9PiB7XG4gIGNvbnN0IHsgaWQgfSA9IHJlcS5wYXJhbXM7XG4gIGNvbnN0IHsgcmVhZCB9ID0gcmVxLmJvZHkgfHwge307XG4gIGNvbnN0IGlkeCA9IG5vdGlmaWNhdGlvbnMuZmluZEluZGV4KChuKSA9PiBuLmlkID09PSBpZCk7XG4gIGlmIChpZHggPT09IC0xKSByZXR1cm4gcmVzLnN0YXR1cyg0MDQpLmpzb24oeyBlcnJvcjogXCJOb3QgZm91bmRcIiB9KTtcbiAgaWYgKHR5cGVvZiByZWFkID09PSBcImJvb2xlYW5cIikgbm90aWZpY2F0aW9uc1tpZHhdLnJlYWQgPSByZWFkO1xuICByZXMuanNvbihub3RpZmljYXRpb25zW2lkeF0pO1xufTtcblxuZXhwb3J0IGNvbnN0IG1hcmtBbGxSZWFkOiBSZXF1ZXN0SGFuZGxlciA9IChfcmVxLCByZXMpID0+IHtcbiAgbm90aWZpY2F0aW9ucy5mb3JFYWNoKChuKSA9PiAobi5yZWFkID0gdHJ1ZSkpO1xuICByZXMuanNvbih7IHN1Y2Nlc3M6IHRydWUgfSk7XG59O1xuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUE2TSxTQUFTLG9CQUE0QjtBQUNsUCxPQUFPLFdBQVc7QUFDbEIsT0FBTyxVQUFVOzs7QUNGcU0sT0FBTztBQUM3TixPQUFPLGFBQWE7QUFDcEIsT0FBTyxVQUFVOzs7QUNDVixJQUFNLGFBQTZCLENBQUMsS0FBSyxRQUFRO0FBQ3RELFFBQU0sV0FBeUI7QUFBQSxJQUM3QixTQUFTO0FBQUEsRUFDWDtBQUNBLE1BQUksT0FBTyxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQy9COzs7QUNPQSxJQUFNLGFBQXlCLENBQUM7QUFDaEMsSUFBTSxRQUFnQixDQUFDO0FBR3ZCLElBQU0sZUFBZSxDQUFDLGFBQTZCO0FBRWpELFNBQU8sT0FBTyxLQUFLLFFBQVEsRUFBRSxTQUFTLFFBQVE7QUFDaEQ7QUFFQSxJQUFNLGlCQUFpQixDQUFDLFVBQWtCLFNBQTBCO0FBRWxFLFNBQU8sT0FBTyxLQUFLLFFBQVEsRUFBRSxTQUFTLFFBQVEsTUFBTTtBQUN0RDtBQUdBLElBQU0saUJBQWlCLENBQUMsTUFBWSxhQUF1QjtBQUV6RCxRQUFNLGNBQWMsT0FBTyxLQUFLLEtBQUssVUFBVSxFQUFFLFFBQVEsS0FBSyxJQUFJLFlBQVksU0FBUyxHQUFHLENBQUMsQ0FBQyxFQUFFLFNBQVMsUUFBUTtBQUMvRyxRQUFNLGVBQWUsT0FBTyxLQUFLLEtBQUssVUFBVSxFQUFFLFFBQVEsS0FBSyxJQUFJLE1BQU0sVUFBVSxDQUFDLENBQUMsRUFBRSxTQUFTLFFBQVE7QUFFeEcsU0FBTyxFQUFFLGFBQWEsYUFBYTtBQUNyQztBQUdPLElBQU0sZUFBK0IsQ0FBQyxLQUFLLFFBQVE7QUFDeEQsTUFBSTtBQUNGLFVBQU0sYUFBNEIsSUFBSTtBQUd0QyxRQUFJLENBQUMsV0FBVyxnQkFBZ0IsQ0FBQyxXQUFXLGFBQWEsQ0FBQyxXQUFXLFNBQ2pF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
