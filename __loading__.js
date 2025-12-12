///<reference path="/Users/benjamingeliher/.vscode/extensions/playcanvas.playcanvas-0.2.2/node_modules/playcanvas/build/playcanvas.d.ts" />;
document.body.style.backgroundColor = "transparent";
document.body.parentNode.style.backgroundColor = "transparent";

window.debounce = (func, delay, leading = true) => {
  let timerId;

  const debounced = (...args) => {
    if (!timerId && leading) {
      func(...args);
    }
    clearTimeout(timerId);

    timerId = setTimeout(() => func(...args), delay);
  };

  const cancel = (_) => {
    if (timerId) clearTimeout(timerId);
    timerId = null;
  };

  return [debounced, cancel];
};

// Function to log loading time of the PlayCanvas app
function logLoadingTime() {
  // Define variables to store timing information
  let startTime = null;
  let endTime = null;

  // Create a wrapper for the existing loading screen function
  const originalLoadingScreen = pc.script.createLoadingScreen;

  pc.script.createLoadingScreen = function (callback) {
    // Call the original loading screen function with a modified callback
    return originalLoadingScreen(function (app) {
      // Track preload start time
      app.on("preload:start", function () {
        startTime = performance.now();

        // Call the original preload:start handlers if any
        if (typeof callback === "function") {
          const originalCallback = callback(app);
          if (originalCallback && originalCallback.onPreloadStart) {
            originalCallback.onPreloadStart();
          }
        }
      });

      // Track preload end time
      app.on("preload:end", function () {
        endTime = performance.now();
        const loadingTimeMs = endTime - startTime;
        const loadingTimeSec = (loadingTimeMs / 1000).toFixed(2);
        console.log(
          `[LOADING SCREEN] PlayCanvas Total loading time: ${loadingTimeMs}ms (${loadingTimeSec}s)`
        );

        arise.postMessage("track", {
          eventType: "initial_loading_complete",
          metadata: {
            strings: [],
            numbers: [loadingTimeMs],
          },
        });

        // Call the original preload:end handlers if any
        if (typeof callback === "function") {
          const originalCallback = callback(app);
          if (originalCallback && originalCallback.onPreloadEnd) {
            originalCallback.onPreloadEnd();
          }
        }
      });

      // Track app start
      app.on("start", function () {
        if (!endTime) {
          endTime = performance.now();
          const loadingTimeMs = endTime - startTime;
          const loadingTimeSec = (loadingTimeMs / 1000).toFixed(2);
          console.log(
            `App started. Total time from preload to start: ${loadingTimeMs}ms (${loadingTimeSec}s)`
          );
        }

        // Call through to the original callback
        if (typeof callback === "function") {
          return callback(app);
        }
      });
    });
  };
}

// Call the function to start tracking loading time
logLoadingTime();

let bridgescript = document.createElement("script");
console.log("Bridge script startload");

// script.type = 'module';
bridgescript.src = window.location.hostname.endsWith("discordsays.com")
  ? "/.proxy/bridge/latest.js"
  : "https://sdk.ariseworlds.com/latest.js";
// Create a new AriseBridgeExperience instance
bridgescript.onload = function () {
  // Replace '*' with the website hostnames you expect to interact with
  window.arise = new AriseBridgeExperience(["*"]);
  console.log("Bridge script loaded");
  arise.on("user-data", (data) => {
    console.log("📩 User data received:", data);
    window.userData = data;
  });
  //window.userData = { detail: { displayName: "Guest" } };
};
bridgescript.onerror = function () {
  console.log("Bridge script failed to load");

  window.arise = new AlwaysFunction();
  window.userData = { details: { displayName: "Guest" } };
  console.log("Using fallback arise object with guest user", arise.userData);
};
document.head.appendChild(bridgescript);

pc.script.createLoadingScreen(function (app) {
  app.on("start", () => arise.postMessage("ready", true));
});

class AlwaysFunction {
  constructor() {
    return new Proxy(this, {
      get: (target, prop) => {
        return (...args) => {
          console.log(`Called method: ${prop}, with arguments:`, args);
          // You can modify the returned function's behavior here.
          return `Result from ${prop}`;
        };
      },
    });
  }
}

/// TEMP FOR SHARING
