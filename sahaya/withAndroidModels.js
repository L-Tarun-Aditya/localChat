const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withAndroidModels(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      // The model lives in the project root's custom folder (ignored by Metro)
      const srcFile = path.join(config.modRequest.projectRoot, 'assets/models/gemma-Kannada-Instruct.Q4_K_M.gguf');
      
      // The destination is inside the Android native assets directory
      const destDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/assets/custom_models');
      const destFile = path.join(destDir, 'gemma-Kannada-Instruct.Q4_K_M.gguf');

      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }
      
      if (fs.existsSync(srcFile)) {
        console.log(`\n📦 [Config Plugin] Copying massive model to Android assets...`);
        // We use copyFileSync because this runs during prebuild
        fs.copyFileSync(srcFile, destFile);
        console.log(`✅ [Config Plugin] Model successfully copied to native assets!`);
      } else {
        console.log(`\n⚠️ [Config Plugin] Model not found at ${srcFile}. Skipping...`);
      }

      return config;
    },
  ]);
};
