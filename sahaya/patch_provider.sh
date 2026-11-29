sed -i 's/sarvam2bGenerationConfig/gemmaKannadaGenerationConfig/g' src/services/inference/SarvamInferenceProvider.ts
sed -i 's/SARVAM_SYSTEM_PROMPT/GEMMA_SYSTEM_PROMPT/g' src/services/inference/SarvamInferenceProvider.ts
sed -i 's/sarvamInferenceProvider/localInferenceProvider/g' src/services/inference/SarvamInferenceProvider.ts
