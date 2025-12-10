// vite.config.ts
import { defineConfig } from "file:///root/app/code/node_modules/vite/dist/node/index.js";
import react from "file:///root/app/code/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";

// server/index.ts
import "file:///root/app/code/node_modules/dotenv/config.js";
import express from "file:///root/app/code/node_modules/express/index.js";
import cors from "file:///root/app/code/node_modules/cors/lib/index.js";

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
var __vite_injected_original_dirname = "/root/app/code";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      protocol: "wss",
      host: "localhost",
      port: void 0,
      timeout: 6e4
    },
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAic2VydmVyL2luZGV4LnRzIiwgInNlcnZlci9yb3V0ZXMvZGVtby50cyIsICJzZXJ2ZXIvcm91dGVzL2F1dGgudHMiLCAic2VydmVyL3JvdXRlcy9ub3RpZmljYXRpb25zLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGVcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9yb290L2FwcC9jb2RlL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L2FwcC9jb2RlL3ZpdGUuY29uZmlnLnRzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnLCBQbHVnaW4gfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHJlYWN0IGZyb20gXCJAdml0ZWpzL3BsdWdpbi1yZWFjdC1zd2NcIjtcbmltcG9ydCBwYXRoIGZyb20gXCJwYXRoXCI7XG5pbXBvcnQgeyBjcmVhdGVTZXJ2ZXIgfSBmcm9tIFwiLi9zZXJ2ZXJcIjtcblxuLy8gaHR0cHM6Ly92aXRlanMuZGV2L2NvbmZpZy9cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoeyBtb2RlIH0pID0+ICh7XG4gIHNlcnZlcjoge1xuICAgIGhvc3Q6IFwiOjpcIixcbiAgICBwb3J0OiA4MDgwLFxuICAgIGhtcjoge1xuICAgICAgcHJvdG9jb2w6IFwid3NzXCIsXG4gICAgICBob3N0OiBcImxvY2FsaG9zdFwiLFxuICAgICAgcG9ydDogdW5kZWZpbmVkLFxuICAgICAgdGltZW91dDogNjAwMDAsXG4gICAgfSxcbiAgICBmczoge1xuICAgICAgYWxsb3c6IFtcIi4vY2xpZW50XCIsIFwiLi9zaGFyZWRcIiwgXCIuXCJdLFxuICAgICAgZGVueTogW1wiLmVudlwiLCBcIi5lbnYuKlwiLCBcIioue2NydCxwZW19XCIsIFwiKiovLmdpdC8qKlwiLCBcInNlcnZlci8qKlwiXSxcbiAgICB9LFxuICB9LFxuICBidWlsZDoge1xuICAgIG91dERpcjogXCJkaXN0L3NwYVwiLFxuICB9LFxuICBwbHVnaW5zOiBbcmVhY3QoKSwgZXhwcmVzc1BsdWdpbigpXSxcbiAgcmVzb2x2ZToge1xuICAgIGFsaWFzOiB7XG4gICAgICBcIkBcIjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgXCIuL2NsaWVudFwiKSxcbiAgICAgIFwiQHNoYXJlZFwiOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCBcIi4vc2hhcmVkXCIpLFxuICAgIH0sXG4gIH0sXG59KSk7XG5cbmZ1bmN0aW9uIGV4cHJlc3NQbHVnaW4oKTogUGx1Z2luIHtcbiAgcmV0dXJuIHtcbiAgICBuYW1lOiBcImV4cHJlc3MtcGx1Z2luXCIsXG4gICAgYXBwbHk6IFwic2VydmVcIiwgLy8gT25seSBhcHBseSBkdXJpbmcgZGV2ZWxvcG1lbnQgKHNlcnZlIG1vZGUpXG4gICAgY29uZmlndXJlU2VydmVyKHNlcnZlcikge1xuICAgICAgY29uc3QgYXBwID0gY3JlYXRlU2VydmVyKCk7XG5cbiAgICAgIC8vIEFkZCBFeHByZXNzIGFwcCBhcyBtaWRkbGV3YXJlIHRvIFZpdGUgZGV2IHNlcnZlclxuICAgICAgc2VydmVyLm1pZGRsZXdhcmVzLnVzZShhcHApO1xuICAgIH0sXG4gIH07XG59XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIi9yb290L2FwcC9jb2RlL3NlcnZlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL2luZGV4LnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L2FwcC9jb2RlL3NlcnZlci9pbmRleC50c1wiO2ltcG9ydCBcImRvdGVudi9jb25maWdcIjtcbmltcG9ydCBleHByZXNzIGZyb20gXCJleHByZXNzXCI7XG5pbXBvcnQgY29ycyBmcm9tIFwiY29yc1wiO1xuaW1wb3J0IHsgaGFuZGxlRGVtbyB9IGZyb20gXCIuL3JvdXRlcy9kZW1vXCI7XG5pbXBvcnQgeyBoYW5kbGVTaWdudXAsIGhhbmRsZU93bmVyU2lnbmluLCBoYW5kbGVTdGFmZlNpZ25pbiB9IGZyb20gXCIuL3JvdXRlcy9hdXRoXCI7XG5pbXBvcnQgeyBnZXROb3RpZmljYXRpb25zLCBwb3N0Tm90aWZpY2F0aW9uLCBwYXRjaE5vdGlmaWNhdGlvbiwgbWFya0FsbFJlYWQgfSBmcm9tIFwiLi9yb3V0ZXMvbm90aWZpY2F0aW9uc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU2VydmVyKCkge1xuICBjb25zdCBhcHAgPSBleHByZXNzKCk7XG5cbiAgLy8gTWlkZGxld2FyZVxuICBhcHAudXNlKGNvcnMoKSk7XG4gIGFwcC51c2UoZXhwcmVzcy5qc29uKCkpO1xuICBhcHAudXNlKGV4cHJlc3MudXJsZW5jb2RlZCh7IGV4dGVuZGVkOiB0cnVlIH0pKTtcblxuICAvLyBFeGFtcGxlIEFQSSByb3V0ZXNcbiAgYXBwLmdldChcIi9hcGkvcGluZ1wiLCAoX3JlcSwgcmVzKSA9PiB7XG4gICAgY29uc3QgcGluZyA9IHByb2Nlc3MuZW52LlBJTkdfTUVTU0FHRSA/PyBcInBpbmdcIjtcbiAgICByZXMuanNvbih7IG1lc3NhZ2U6IHBpbmcgfSk7XG4gIH0pO1xuXG4gIGFwcC5nZXQoXCIvYXBpL2RlbW9cIiwgaGFuZGxlRGVtbyk7XG5cbiAgLy8gQXV0aGVudGljYXRpb24gcm91dGVzXG4gIGFwcC5wb3N0KFwiL2FwaS9hdXRoL3NpZ251cFwiLCBoYW5kbGVTaWdudXApO1xuICBhcHAucG9zdChcIi9hcGkvYXV0aC9vd25lci1zaWduaW5cIiwgaGFuZGxlT3duZXJTaWduaW4pO1xuICBhcHAucG9zdChcIi9hcGkvYXV0aC9zdGFmZi1zaWduaW5cIiwgaGFuZGxlU3RhZmZTaWduaW4pO1xuXG4gIC8vIE5vdGlmaWNhdGlvbnMgQVBJXG4gIGFwcC5wb3N0KFwiL2FwaS9ub3RpZmljYXRpb25zL21hcmstYWxsLXJlYWRcIiwgbWFya0FsbFJlYWQpO1xuICBhcHAucG9zdChcIi9hcGkvbm90aWZpY2F0aW9uc1wiLCBwb3N0Tm90aWZpY2F0aW9uKTtcbiAgYXBwLmdldChcIi9hcGkvbm90aWZpY2F0aW9uc1wiLCBnZXROb3RpZmljYXRpb25zKTtcbiAgYXBwLnBhdGNoKFwiL2FwaS9ub3RpZmljYXRpb25zLzppZFwiLCBwYXRjaE5vdGlmaWNhdGlvbik7XG5cbiAgcmV0dXJuIGFwcDtcbn1cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9kZW1vLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvZGVtby50c1wiO2ltcG9ydCB7IFJlcXVlc3RIYW5kbGVyIH0gZnJvbSBcImV4cHJlc3NcIjtcbmltcG9ydCB7IERlbW9SZXNwb25zZSB9IGZyb20gXCJAc2hhcmVkL2FwaVwiO1xuXG5leHBvcnQgY29uc3QgaGFuZGxlRGVtbzogUmVxdWVzdEhhbmRsZXIgPSAocmVxLCByZXMpID0+IHtcbiAgY29uc3QgcmVzcG9uc2U6IERlbW9SZXNwb25zZSA9IHtcbiAgICBtZXNzYWdlOiBcIkhlbGxvIGZyb20gRXhwcmVzcyBzZXJ2ZXJcIixcbiAgfTtcbiAgcmVzLnN0YXR1cygyMDApLmpzb24ocmVzcG9uc2UpO1xufTtcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9hdXRoLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvYXV0aC50c1wiO2ltcG9ydCB7IFJlcXVlc3RIYW5kbGVyIH0gZnJvbSBcImV4cHJlc3NcIjtcbmltcG9ydCB7XG4gIFNpZ251cFJlcXVlc3QsXG4gIFNpZ251cFJlc3BvbnNlLFxuICBTdGFmZlNpZ25pblJlcXVlc3QsXG4gIE93bmVyU2lnbmluUmVxdWVzdCxcbiAgU2lnbmluUmVzcG9uc2UsXG4gIEFwaVJlc3BvbnNlLFxuICBVc2VyLFxuICBCdXNpbmVzcyxcbiAgQnVzaW5lc3NUeXBlLFxuICBVc2VyUm9sZVxufSBmcm9tIFwiQHNoYXJlZC9hcGlcIjtcblxuLy8gTW9jayBkYXRhYmFzZSAtIEluIHByb2R1Y3Rpb24sIHRoaXMgd291bGQgYmUgcmVwbGFjZWQgd2l0aCBhY3R1YWwgZGF0YWJhc2Ugb3BlcmF0aW9uc1xuY29uc3QgYnVzaW5lc3NlczogQnVzaW5lc3NbXSA9IFtdO1xuY29uc3QgdXNlcnM6IFVzZXJbXSA9IFtdO1xuXG4vLyBIZWxwZXIgZnVuY3Rpb25zIGZvciBwYXNzd29yZCBoYXNoaW5nIChpbiBwcm9kdWN0aW9uLCB1c2UgYmNyeXB0KVxuY29uc3QgaGFzaFBhc3N3b3JkID0gKHBhc3N3b3JkOiBzdHJpbmcpOiBzdHJpbmcgPT4ge1xuICAvLyBUaGlzIGlzIGEgbW9jayBpbXBsZW1lbnRhdGlvbiAtIHVzZSBwcm9wZXIgYmNyeXB0IGluIHByb2R1Y3Rpb25cbiAgcmV0dXJuIEJ1ZmZlci5mcm9tKHBhc3N3b3JkKS50b1N0cmluZygnYmFzZTY0Jyk7XG59O1xuXG5jb25zdCB2ZXJpZnlQYXNzd29yZCA9IChwYXNzd29yZDogc3RyaW5nLCBoYXNoOiBzdHJpbmcpOiBib29sZWFuID0+IHtcbiAgLy8gVGhpcyBpcyBhIG1vY2sgaW1wbGVtZW50YXRpb24gLSB1c2UgcHJvcGVyIGJjcnlwdCBpbiBwcm9kdWN0aW9uXG4gIHJldHVybiBCdWZmZXIuZnJvbShwYXNzd29yZCkudG9TdHJpbmcoJ2Jhc2U2NCcpID09PSBoYXNoO1xufTtcblxuLy8gSGVscGVyIGZ1bmN0aW9uIHRvIGdlbmVyYXRlIEpXVCB0b2tlbnMgKGluIHByb2R1Y3Rpb24sIHVzZSBwcm9wZXIgSldUIGxpYnJhcnkpXG5jb25zdCBnZW5lcmF0ZVRva2VucyA9ICh1c2VyOiBVc2VyLCBidXNpbmVzczogQnVzaW5lc3MpID0+IHtcbiAgLy8gVGhpcyBpcyBhIG1vY2sgaW1wbGVtZW50YXRpb24gLSB1c2UgcHJvcGVyIEpXVCBpbiBwcm9kdWN0aW9uXG4gIGNvbnN0IGFjY2Vzc1Rva2VuID0gQnVmZmVyLmZyb20oSlNPTi5zdHJpbmdpZnkoeyB1c2VySWQ6IHVzZXIuaWQsIGJ1c2luZXNzSWQ6IGJ1c2luZXNzLmlkIH0pKS50b1N0cmluZygnYmFzZTY0Jyk7XG4gIGNvbnN0IHJlZnJlc2hUb2tlbiA9IEJ1ZmZlci5mcm9tKEpTT04uc3RyaW5naWZ5KHsgdXNlcklkOiB1c2VyLmlkLCB0eXBlOiAncmVmcmVzaCcgfSkpLnRvU3RyaW5nKCdiYXNlNjQnKTtcbiAgXG4gIHJldHVybiB7IGFjY2Vzc1Rva2VuLCByZWZyZXNoVG9rZW4gfTtcbn07XG5cbi8vIEJ1c2luZXNzIE93bmVyIFNpZ251cFxuZXhwb3J0IGNvbnN0IGhhbmRsZVNpZ251cDogUmVxdWVzdEhhbmRsZXIgPSAocmVxLCByZXMpID0+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCBzaWdudXBEYXRhOiBTaWdudXBSZXF1ZXN0ID0gcmVxLmJvZHk7XG5cbiAgICAvLyBWYWxpZGF0ZSByZXF1aXJlZCBmaWVsZHNcbiAgICBpZiAoIXNpZ251cERhdGEuYnVzaW5lc3NOYW1lIHx8ICFzaWdudXBEYXRhLm93bmVyTmFtZSB8fCAhc2lnbnVwRGF0YS5lbWFpbCB8fCBcbiAgICAgICAgIXNpZ251cERhdGEucGhvbmUgfHwgIXNpZ251cERhdGEub3duZXJQYXNzd29yZCB8fCAhc2lnbnVwRGF0YS5zdGFmZlBhc3N3b3JkKSB7XG4gICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDApLmpzb24oe1xuICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdBbGwgZmllbGRzIGFyZSByZXF1aXJlZCdcbiAgICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGJ1c2luZXNzIGFscmVhZHkgZXhpc3RzXG4gICAgY29uc3QgZXhpc3RpbmdCdXNpbmVzcyA9IGJ1c2luZXNzZXMuZmluZChiID0+IFxuICAgICAgYi5uYW1lLnRvTG93ZXJDYXNlKCkgPT09IHNpZ251cERhdGEuYnVzaW5lc3NOYW1lLnRvTG93ZXJDYXNlKCkgfHxcbiAgICAgIGIub3duZXJFbWFpbC50b0xvd2VyQ2FzZSgpID09PSBzaWdudXBEYXRhLmVtYWlsLnRvTG93ZXJDYXNlKClcbiAgICApO1xuXG4gICAgaWYgKGV4aXN0aW5nQnVzaW5lc3MpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMCkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0J1c2luZXNzIG5hbWUgb3IgZW1haWwgYWxyZWFkeSBleGlzdHMnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYnVzaW5lc3NcbiAgICBjb25zdCBidXNpbmVzc0lkID0gYGJpel8ke0RhdGUubm93KCl9XyR7TWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc3Vic3RyKDIsIDkpfWA7XG4gICAgY29uc3QgYnVzaW5lc3M6IEJ1c2luZXNzID0ge1xuICAgICAgaWQ6IGJ1c2luZXNzSWQsXG4gICAgICBuYW1lOiBzaWdudXBEYXRhLmJ1c2luZXNzTmFtZSxcbiAgICAgIHR5cGU6IHNpZ251cERhdGEuYnVzaW5lc3NUeXBlLFxuICAgICAgb3duZXJOYW1lOiBzaWdudXBEYXRhLm93bmVyTmFtZSxcbiAgICAgIG93bmVyRW1haWw6IHNpZ251cERhdGEuZW1haWwsXG4gICAgICBvd25lclBob25lOiBzaWdudXBEYXRhLnBob25lLFxuICAgICAgb3duZXJQYXNzd29yZDogaGFzaFBhc3N3b3JkKHNpZ251cERhdGEub3duZXJQYXNzd29yZCksXG4gICAgICBzdGFmZlBhc3N3b3JkOiBoYXNoUGFzc3dvcmQoc2lnbnVwRGF0YS5zdGFmZlBhc3N3b3JkKSxcbiAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgc2V0dGluZ3M6IHtcbiAgICAgICAgb2ZmbGluZU1vZGU6IFsncmV0YWlsZXInLCAnc2VydmljZSddLmluY2x1ZGVzKHNpZ251cERhdGEuYnVzaW5lc3NUeXBlKSxcbiAgICAgICAgYWlBc3Npc3RhbnRFbmFibGVkOiBmYWxzZSxcbiAgICAgICAgdGhlbWU6ICdsaWdodCcsXG4gICAgICAgIGN1cnJlbmN5OiAnVVNEJyxcbiAgICAgICAgdGltZVpvbmU6ICdVVEMnLFxuICAgICAgICBsYW5ndWFnZTogJ2VuJ1xuICAgICAgfVxuICAgIH07XG5cbiAgICAvLyBDcmVhdGUgb3duZXIgdXNlclxuICAgIGNvbnN0IHVzZXJJZCA9IGB1c2VyXyR7RGF0ZS5ub3coKX1fJHtNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zdWJzdHIoMiwgOSl9YDtcbiAgICBjb25zdCB1c2VyOiBVc2VyID0ge1xuICAgICAgaWQ6IHVzZXJJZCxcbiAgICAgIG5hbWU6IHNpZ251cERhdGEub3duZXJOYW1lLFxuICAgICAgZW1haWw6IHNpZ251cERhdGEuZW1haWwsXG4gICAgICBwaG9uZTogc2lnbnVwRGF0YS5waG9uZSxcbiAgICAgIHJvbGU6ICdvd25lcicsXG4gICAgICBidXNpbmVzc0lkOiBidXNpbmVzc0lkLFxuICAgICAgY3JlYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICBsYXN0QWN0aXZlOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICB9O1xuXG4gICAgLy8gU2F2ZSB0byBtb2NrIGRhdGFiYXNlXG4gICAgYnVzaW5lc3Nlcy5wdXNoKGJ1c2luZXNzKTtcbiAgICB1c2Vycy5wdXNoKHVzZXIpO1xuXG4gICAgLy8gR2VuZXJhdGUgdG9rZW5zXG4gICAgY29uc3QgdG9rZW5zID0gZ2VuZXJhdGVUb2tlbnModXNlciwgYnVzaW5lc3MpO1xuXG4gICAgY29uc3QgcmVzcG9uc2U6IFNpZ251cFJlc3BvbnNlID0ge1xuICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgIHVzZXIsXG4gICAgICBidXNpbmVzcyxcbiAgICAgIHRva2Vuc1xuICAgIH07XG5cbiAgICByZXMuc3RhdHVzKDIwMSkuanNvbihyZXNwb25zZSk7XG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgY29uc29sZS5lcnJvcignU2lnbnVwIGVycm9yOicsIGVycm9yKTtcbiAgICByZXMuc3RhdHVzKDUwMCkuanNvbih7XG4gICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgIGVycm9yOiAnSW50ZXJuYWwgc2VydmVyIGVycm9yJ1xuICAgIH0gYXMgQXBpUmVzcG9uc2U8bnVsbD4pO1xuICB9XG59O1xuXG4vLyBPd25lciBTaWduaW5cbmV4cG9ydCBjb25zdCBoYW5kbGVPd25lclNpZ25pbjogUmVxdWVzdEhhbmRsZXIgPSAocmVxLCByZXMpID0+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCBzaWduaW5EYXRhOiBPd25lclNpZ25pblJlcXVlc3QgPSByZXEuYm9keTtcblxuICAgIC8vIFZhbGlkYXRlIHJlcXVpcmVkIGZpZWxkc1xuICAgIGlmICghc2lnbmluRGF0YS5lbWFpbCB8fCAhc2lnbmluRGF0YS5vd25lclBhc3N3b3JkKSB7XG4gICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDApLmpzb24oe1xuICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdFbWFpbCBhbmQgcGFzc3dvcmQgYXJlIHJlcXVpcmVkJ1xuICAgICAgfSBhcyBBcGlSZXNwb25zZTxudWxsPik7XG4gICAgfVxuXG4gICAgLy8gRmluZCBidXNpbmVzcyBieSBvd25lciBlbWFpbFxuICAgIGNvbnN0IGJ1c2luZXNzID0gYnVzaW5lc3Nlcy5maW5kKGIgPT4gXG4gICAgICBiLm93bmVyRW1haWwudG9Mb3dlckNhc2UoKSA9PT0gc2lnbmluRGF0YS5lbWFpbC50b0xvd2VyQ2FzZSgpXG4gICAgKTtcblxuICAgIGlmICghYnVzaW5lc3MpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMSkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0ludmFsaWQgZW1haWwgb3IgcGFzc3dvcmQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBWZXJpZnkgb3duZXIgcGFzc3dvcmRcbiAgICBpZiAoIXZlcmlmeVBhc3N3b3JkKHNpZ25pbkRhdGEub3duZXJQYXNzd29yZCwgYnVzaW5lc3Mub3duZXJQYXNzd29yZCkpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMSkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0ludmFsaWQgZW1haWwgb3IgcGFzc3dvcmQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBGaW5kIG93bmVyIHVzZXJcbiAgICBjb25zdCB1c2VyID0gdXNlcnMuZmluZCh1ID0+IHUuYnVzaW5lc3NJZCA9PT0gYnVzaW5lc3MuaWQgJiYgdS5yb2xlID09PSAnb3duZXInKTtcblxuICAgIGlmICghdXNlcikge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNTAwKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnT3duZXIgdXNlciBub3QgZm91bmQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgbGFzdCBhY3RpdmVcbiAgICB1c2VyLmxhc3RBY3RpdmUgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCk7XG5cbiAgICAvLyBHZW5lcmF0ZSB0b2tlbnNcbiAgICBjb25zdCB0b2tlbnMgPSBnZW5lcmF0ZVRva2Vucyh1c2VyLCBidXNpbmVzcyk7XG5cbiAgICBjb25zdCByZXNwb25zZTogU2lnbmluUmVzcG9uc2UgPSB7XG4gICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgdXNlcixcbiAgICAgIGJ1c2luZXNzLFxuICAgICAgdG9rZW5zXG4gICAgfTtcblxuICAgIHJlcy5zdGF0dXMoMjAwKS5qc29uKHJlc3BvbnNlKTtcbiAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICBjb25zb2xlLmVycm9yKCdPd25lciBzaWduaW4gZXJyb3I6JywgZXJyb3IpO1xuICAgIHJlcy5zdGF0dXMoNTAwKS5qc29uKHtcbiAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgZXJyb3I6ICdJbnRlcm5hbCBzZXJ2ZXIgZXJyb3InXG4gICAgfSBhcyBBcGlSZXNwb25zZTxudWxsPik7XG4gIH1cbn07XG5cbi8vIFN0YWZmIFNpZ25pblxuZXhwb3J0IGNvbnN0IGhhbmRsZVN0YWZmU2lnbmluOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHNpZ25pbkRhdGE6IFN0YWZmU2lnbmluUmVxdWVzdCA9IHJlcS5ib2R5O1xuXG4gICAgLy8gVmFsaWRhdGUgcmVxdWlyZWQgZmllbGRzXG4gICAgaWYgKCFzaWduaW5EYXRhLm5hbWUgfHwgIXNpZ25pbkRhdGEuYnVzaW5lc3NOYW1lIHx8ICFzaWduaW5EYXRhLnN0YWZmUGFzc3dvcmQgfHxcbiAgICAgICAgIXNpZ25pbkRhdGEuZW1haWwgfHwgIXNpZ25pbkRhdGEucGhvbmUgfHwgIXNpZ25pbkRhdGEucm9sZSkge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAwKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnQWxsIGZpZWxkcyBhcmUgcmVxdWlyZWQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBGaW5kIGJ1c2luZXNzIGJ5IG5hbWVcbiAgICBjb25zdCBidXNpbmVzcyA9IGJ1c2luZXNzZXMuZmluZChiID0+IFxuICAgICAgYi5uYW1lLnRvTG93ZXJDYXNlKCkgPT09IHNpZ25pbkRhdGEuYnVzaW5lc3NOYW1lLnRvTG93ZXJDYXNlKClcbiAgICApO1xuXG4gICAgaWYgKCFidXNpbmVzcykge1xuICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAxKS5qc29uKHtcbiAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgIGVycm9yOiAnQnVzaW5lc3Mgbm90IGZvdW5kIG9yIGludmFsaWQgY3JlZGVudGlhbHMnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBWZXJpZnkgc3RhZmYgcGFzc3dvcmRcbiAgICBpZiAoIXZlcmlmeVBhc3N3b3JkKHNpZ25pbkRhdGEuc3RhZmZQYXNzd29yZCwgYnVzaW5lc3Muc3RhZmZQYXNzd29yZCkpIHtcbiAgICAgIHJldHVybiByZXMuc3RhdHVzKDQwMSkuanNvbih7XG4gICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICBlcnJvcjogJ0ludmFsaWQgc3RhZmYgcGFzc3dvcmQnXG4gICAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBzdGFmZiB1c2VyIGFscmVhZHkgZXhpc3RzXG4gICAgbGV0IHVzZXIgPSB1c2Vycy5maW5kKHUgPT4gXG4gICAgICB1LmJ1c2luZXNzSWQgPT09IGJ1c2luZXNzLmlkICYmIFxuICAgICAgdS5lbWFpbC50b0xvd2VyQ2FzZSgpID09PSBzaWduaW5EYXRhLmVtYWlsLnRvTG93ZXJDYXNlKClcbiAgICApO1xuXG4gICAgaWYgKCF1c2VyKSB7XG4gICAgICAvLyBDcmVhdGUgbmV3IHN0YWZmIHVzZXJcbiAgICAgIGNvbnN0IHVzZXJJZCA9IGB1c2VyXyR7RGF0ZS5ub3coKX1fJHtNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zdWJzdHIoMiwgOSl9YDtcbiAgICAgIHVzZXIgPSB7XG4gICAgICAgIGlkOiB1c2VySWQsXG4gICAgICAgIG5hbWU6IHNpZ25pbkRhdGEubmFtZSxcbiAgICAgICAgZW1haWw6IHNpZ25pbkRhdGEuZW1haWwsXG4gICAgICAgIHBob25lOiBzaWduaW5EYXRhLnBob25lLFxuICAgICAgICByb2xlOiBzaWduaW5EYXRhLnJvbGUsXG4gICAgICAgIGJ1c2luZXNzSWQ6IGJ1c2luZXNzLmlkLFxuICAgICAgICBjcmVhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgbGFzdEFjdGl2ZTogbmV3IERhdGUoKS50b0lTT1N0cmluZygpXG4gICAgICB9O1xuICAgICAgdXNlcnMucHVzaCh1c2VyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVXBkYXRlIGV4aXN0aW5nIHVzZXIgaW5mb3JtYXRpb25cbiAgICAgIHVzZXIubmFtZSA9IHNpZ25pbkRhdGEubmFtZTtcbiAgICAgIHVzZXIucGhvbmUgPSBzaWduaW5EYXRhLnBob25lO1xuICAgICAgdXNlci5yb2xlID0gc2lnbmluRGF0YS5yb2xlO1xuICAgICAgdXNlci5sYXN0QWN0aXZlID0gbmV3IERhdGUoKS50b0lTT1N0cmluZygpO1xuICAgIH1cblxuICAgIC8vIEdlbmVyYXRlIHRva2Vuc1xuICAgIGNvbnN0IHRva2VucyA9IGdlbmVyYXRlVG9rZW5zKHVzZXIsIGJ1c2luZXNzKTtcblxuICAgIGNvbnN0IHJlc3BvbnNlOiBTaWduaW5SZXNwb25zZSA9IHtcbiAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICB1c2VyLFxuICAgICAgYnVzaW5lc3MsXG4gICAgICB0b2tlbnNcbiAgICB9O1xuXG4gICAgcmVzLnN0YXR1cygyMDApLmpzb24ocmVzcG9uc2UpO1xuICB9IGNhdGNoIChlcnJvcikge1xuICAgIGNvbnNvbGUuZXJyb3IoJ1N0YWZmIHNpZ25pbiBlcnJvcjonLCBlcnJvcik7XG4gICAgcmVzLnN0YXR1cyg1MDApLmpzb24oe1xuICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICBlcnJvcjogJ0ludGVybmFsIHNlcnZlciBlcnJvcidcbiAgICB9IGFzIEFwaVJlc3BvbnNlPG51bGw+KTtcbiAgfVxufTtcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL3Jvb3QvYXBwL2NvZGUvc2VydmVyL3JvdXRlcy9ub3RpZmljYXRpb25zLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L2FwcC9jb2RlL3NlcnZlci9yb3V0ZXMvbm90aWZpY2F0aW9ucy50c1wiO2ltcG9ydCB7IFJlcXVlc3RIYW5kbGVyIH0gZnJvbSBcImV4cHJlc3NcIjtcblxuaW50ZXJmYWNlIEFwcE5vdGlmaWNhdGlvbiB7XG4gIGlkOiBzdHJpbmc7XG4gIHR5cGU6IFwicHJvZHVjdGlvblwiIHwgXCJpbnZlbnRvcnlcIiB8IFwicmVjaXBlXCIgfCBcImluZm9cIjtcbiAgdGl0bGU6IHN0cmluZztcbiAgbWVzc2FnZTogc3RyaW5nO1xuICBsaW5rPzogc3RyaW5nO1xuICBjcmVhdGVkQXQ6IHN0cmluZztcbiAgcmVhZDogYm9vbGVhbjtcbn1cblxuY29uc3Qgbm90aWZpY2F0aW9uczogQXBwTm90aWZpY2F0aW9uW10gPSBbXTtcblxuZXhwb3J0IGNvbnN0IHBvc3ROb3RpZmljYXRpb246IFJlcXVlc3RIYW5kbGVyID0gKHJlcSwgcmVzKSA9PiB7XG4gIGNvbnN0IHsgdHlwZSwgdGl0bGUsIG1lc3NhZ2UsIGxpbmsgfSA9IHJlcS5ib2R5IHx8IHt9O1xuICBpZiAoIXR5cGUgfHwgIXRpdGxlIHx8ICFtZXNzYWdlKSB7XG4gICAgcmV0dXJuIHJlcy5zdGF0dXMoNDAwKS5qc29uKHsgZXJyb3I6IFwidHlwZSwgdGl0bGUgYW5kIG1lc3NhZ2UgYXJlIHJlcXVpcmVkXCIgfSk7XG4gIH1cbiAgY29uc3QgaWQgPSBgJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnNsaWNlKDIpfWA7XG4gIGNvbnN0IGl0ZW06IEFwcE5vdGlmaWNhdGlvbiA9IHtcbiAgICBpZCxcbiAgICB0eXBlLFxuICAgIHRpdGxlLFxuICAgIG1lc3NhZ2UsXG4gICAgbGluayxcbiAgICBjcmVhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICByZWFkOiBmYWxzZSxcbiAgfTtcbiAgbm90aWZpY2F0aW9ucy51bnNoaWZ0KGl0ZW0pO1xuICByZXMuanNvbihpdGVtKTtcbn07XG5cbmV4cG9ydCBjb25zdCBnZXROb3RpZmljYXRpb25zOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICBjb25zdCB1bnJlYWQgPSByZXEucXVlcnkudW5yZWFkID09PSBcInRydWVcIjtcbiAgY29uc3QgbGlzdCA9IHVucmVhZCA/IG5vdGlmaWNhdGlvbnMuZmlsdGVyKChuKSA9PiAhbi5yZWFkKSA6IG5vdGlmaWNhdGlvbnM7XG4gIHJlcy5qc29uKGxpc3QpO1xufTtcblxuZXhwb3J0IGNvbnN0IHBhdGNoTm90aWZpY2F0aW9uOiBSZXF1ZXN0SGFuZGxlciA9IChyZXEsIHJlcykgPT4ge1xuICBjb25zdCB7IGlkIH0gPSByZXEucGFyYW1zO1xuICBjb25zdCB7IHJlYWQgfSA9IHJlcS5ib2R5IHx8IHt9O1xuICBjb25zdCBpZHggPSBub3RpZmljYXRpb25zLmZpbmRJbmRleCgobikgPT4gbi5pZCA9PT0gaWQpO1xuICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuIHJlcy5zdGF0dXMoNDA0KS5qc29uKHsgZXJyb3I6IFwiTm90IGZvdW5kXCIgfSk7XG4gIGlmICh0eXBlb2YgcmVhZCA9PT0gXCJib29sZWFuXCIpIG5vdGlmaWNhdGlvbnNbaWR4XS5yZWFkID0gcmVhZDtcbiAgcmVzLmpzb24obm90aWZpY2F0aW9uc1tpZHhdKTtcbn07XG5cbmV4cG9ydCBjb25zdCBtYXJrQWxsUmVhZDogUmVxdWVzdEhhbmRsZXIgPSAoX3JlcSwgcmVzKSA9PiB7XG4gIG5vdGlmaWNhdGlvbnMuZm9yRWFjaCgobikgPT4gKG4ucmVhZCA9IHRydWUpKTtcbiAgcmVzLmpzb24oeyBzdWNjZXNzOiB0cnVlIH0pO1xufTtcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBNE4sU0FBUyxvQkFBNEI7QUFDalEsT0FBTyxXQUFXO0FBQ2xCLE9BQU8sVUFBVTs7O0FDRm9OLE9BQU87QUFDNU8sT0FBTyxhQUFhO0FBQ3BCLE9BQU8sVUFBVTs7O0FDQ1YsSUFBTSxhQUE2QixDQUFDLEtBQUssUUFBUTtBQUN0RCxRQUFNLFdBQXlCO0FBQUEsSUFDN0IsU0FBUztBQUFBLEVBQ1g7QUFDQSxNQUFJLE9BQU8sR0FBRyxFQUFFLEtBQUssUUFBUTtBQUMvQjs7O0FDT0EsSUFBTSxhQUF5QixDQUFDO0FBQ2hDLElBQU0sUUFBZ0IsQ0FBQztBQUd2QixJQUFNLGVBQWUsQ0FBQyxhQUE2QjtBQUVqRCxTQUFPLE9BQU8sS0FBSyxRQUFRLEVBQUUsU0FBUyxRQUFRO0FBQ2hEO0FBRUEsSUFBTSxpQkFBaUIsQ0FBQyxVQUFrQixTQUEwQjtBQUVsRSxTQUFPLE9BQU8sS0FBSyxRQUFRLEVBQUUsU0FBUyxRQUFRLE1BQU07QUFDdEQ7QUFHQSxJQUFNLGlCQUFpQixDQUFDLE1BQVksYUFBdUI7QUFFekQsUUFBTSxjQUFjLE9BQU8sS0FBSyxLQUFLLFVBQVUsRUFBRSxRQUFRLEtBQUssSUFBSSxZQUFZLFNBQVMsR0FBRyxDQUFDLENBQUMsRUFBRSxTQUFTLFFBQVE7QUFDL0csUUFBTSxlQUFlLE9BQU8sS0FBSyxLQUFLLFVBQVUsRUFBRSxRQUFRLEtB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
