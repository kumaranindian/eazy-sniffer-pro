import { randomBytes } from 'crypto';

export class LicenseGenerator {
  /**
   * Generate a unique license key
   * Format: XXXX-XXXX-XXXX-XXXX (e.g., 404APP-00000000-000000)
   */
  static generate(): string {
    const segments: string[] = [];
    
    // First segment: Product identifier
    segments.push('404APP');
    
    // Second segment: Random 8-digit number
    const randomNum = Math.floor(10000000 + Math.random() * 90000000);
    segments.push(randomNum.toString());
    
    // Third segment: Sequential or random 6-digit number
    const seqNum = Math.floor(100000 + Math.random() * 900000);
    segments.push(seqNum.toString().padStart(6, '0'));
    
    return segments.join('-');
  }

  /**
   * Generate alternative format license key
   * Format: XXXX-XXXX-XXXX-XXXX (all random hex)
   */
  static generateHex(): string {
    const segments: string[] = [];
    
    for (let i = 0; i < 4; i++) {
      const segment = randomBytes(2)
        .toString('hex')
        .toUpperCase()
        .substring(0, 4);
      segments.push(segment);
    }
    
    return segments.join('-');
  }

  /**
   * Validate license key format
   */
  static isValidFormat(key: string): boolean {
    // Accept both formats:
    // 404APP-00000000-000000
    // XXXX-XXXX-XXXX-XXXX
    const pattern1 = /^404APP-\d{8}-\d{6}$/;
    const pattern2 = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
    
    return pattern1.test(key) || pattern2.test(key);
  }

  /**
   * Normalize license key (remove spaces, convert to uppercase)
   */
  static normalize(key: string): string {
    return key.trim().toUpperCase().replace(/\s+/g, '');
  }
}
