
import os
import wave
from piper import PiperVoice

MODEL = "models/hi_IN-priyamvada-medium.onnx"
OUTPUT = "onray-local-test.wav"

news_script = """
नमस्कार, आप देख रहे हैं हमारा न्यूज़ बुलेटिन।

छत्तीसगढ़ से एक महत्वपूर्ण खबर सामने आ रही है।
राज्य में सौर ऊर्जा को बढ़ावा देने के लिए लगातार प्रयास किए जा रहे हैं।

प्रधानमंत्री सूर्य घर मुफ्त बिजली योजना के तहत पात्र घरेलू उपभोक्ताओं को सब्सिडी का लाभ मिल सकता है।

योजना का लाभ लेने से पहले आधिकारिक दिशा-निर्देश और पात्रता की जानकारी अवश्य जांचें।

ऐसी ही महत्वपूर्ण खबरों के लिए हमारे चैनल से जुड़े रहिए।
धन्यवाद।
"""

print("Loading Piper voice...")
voice = PiperVoice.load(MODEL)

print("Generating audio...")

with wave.open(OUTPUT, "wb") as wav_file:
    voice.synthesize_wav(news_script, wav_file)

size = os.path.getsize(OUTPUT)
print(f"Audio generated: {os.path.abspath(OUTPUT)}")
print(f"File size: {size:,} bytes")

if size == 0:
    raise RuntimeError("Audio generation failed: empty WAV file")

print("Success!")
