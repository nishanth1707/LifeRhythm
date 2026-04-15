class AudioService {
  private audioContext: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isPlaying = false;

  private init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  public playAlert(volume: number = 1) {
    this.init();
    if (this.isPlaying || !this.audioContext) return;

    this.oscillator = this.audioContext.createOscillator();
    this.gainNode = this.audioContext.createGain();

    this.oscillator.type = 'sine';
    this.oscillator.frequency.setValueAtTime(880, this.audioContext.currentTime); // A5
    this.oscillator.frequency.exponentialRampToValueAtTime(440, this.audioContext.currentTime + 0.5);
    
    this.gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    this.gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

    this.oscillator.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    this.oscillator.start();
    this.isPlaying = true;
    this.oscillator.stop(this.audioContext.currentTime + 0.5);

    this.oscillator.onended = () => {
      this.isPlaying = false;
    };
  }
}

export const audioService = new AudioService();