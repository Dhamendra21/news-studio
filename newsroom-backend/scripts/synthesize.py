import argparse
import io
import json
import os
import sys
import wave

# Ensure standard output / input uses UTF-8 encoding
if sys.stdout.encoding != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")
if sys.stderr.encoding != "utf-8":
    sys.stderr.reconfigure(encoding="utf-8")
if sys.stdin.encoding != "utf-8":
    sys.stdin.reconfigure(encoding="utf-8")

def main():
    parser = argparse.ArgumentParser(description="Piper TTS Hindi Audio Synthesis Script")
    parser.add_argument("--model", required=True, help="Path to .onnx model file")
    parser.add_argument("--config", required=False, help="Path to .onnx.json config file")
    parser.add_argument("--output", required=True, help="Destination .wav file path")
    parser.add_argument("--speaker", type=int, default=0, help="Speaker ID")
    parser.add_argument("--length-scale", type=float, default=1.0, help="Phoneme length scale (speech rate)")
    parser.add_argument("--noise-scale", type=float, default=0.667, help="Noise scale (variability)")
    parser.add_argument("--noise-w", type=float, default=0.8, help="Noise width")
    parser.add_argument("--threads", type=int, default=1, help="Number of CPU threads for ONNX runtime")

    args = parser.parse_args()

    # Read UTF-8 text from stdin
    try:
        if sys.stdin.isatty():
            print(json.dumps({"success": False, "error": "No input text provided via stdin"}), file=sys.stderr)
            sys.exit(1)
        
        text = sys.stdin.read().strip()
        if not text:
            print(json.dumps({"success": False, "error": "Input text is empty"}), file=sys.stderr)
            sys.exit(1)
    except Exception as e:
        print(json.dumps({"success": False, "error": f"Failed reading stdin: {str(e)}"}), file=sys.stderr)
        sys.exit(1)

    # Validate model path
    if not os.path.exists(args.model):
        print(json.dumps({"success": False, "error": f"Model file not found: {args.model}"}), file=sys.stderr)
        sys.exit(1)

    # Restrict ONNX / OMP / MKL threads for low-resource 2-core CPU
    os.environ["OMP_NUM_THREADS"] = str(args.threads)
    os.environ["MKL_NUM_THREADS"] = str(args.threads)
    os.environ["OPENBLAS_NUM_THREADS"] = str(args.threads)

    try:
        from piper import PiperVoice
        from piper.config import SynthesisConfig

        config_path = args.config if args.config and os.path.exists(args.config) else None
        voice = PiperVoice.load(args.model, config_path=config_path)

        syn_config = SynthesisConfig(
            speaker_id=args.speaker,
            length_scale=args.length_scale,
            noise_scale=args.noise_scale,
            noise_w_scale=args.noise_w
        )

        os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)

        with wave.open(args.output, "wb") as wav_file:
            # Explicitly set WAV format headers before synthesis
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)  # 16-bit
            wav_file.setframerate(voice.config.sample_rate)
            voice.synthesize_wav(text, wav_file, syn_config=syn_config, set_wav_format=False)

        file_size = os.path.getsize(args.output)
        if file_size == 0:
            print(json.dumps({"success": False, "error": "Generated WAV file is 0 bytes"}), file=sys.stderr)
            sys.exit(1)

        duration = 0.0
        try:
            with wave.open(args.output, "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                duration = round(frames / float(rate), 2)
        except Exception:
            pass

        result = {
            "success": True,
            "output": os.path.abspath(args.output),
            "sizeBytes": file_size,
            "durationSeconds": duration
        }
        print(json.dumps(result))
        sys.exit(0)

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
