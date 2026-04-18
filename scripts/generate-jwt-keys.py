#!/usr/bin/env python3

"""
Generate RSA key pair for LINE JWT Channel Access Token v2.1

This script generates a 2048-bit RSA key pair in JWK format
according to LINE documentation requirements using JWCrypto.

Requirements:
    pip install jwcrypto

Usage: python3 scripts/generate-jwt-keys.py [output-dir]
Default output directory: ./keys
"""

import json
import os
import sys
from pathlib import Path

try:
    from jwcrypto import jwk
except ImportError:
    print("❌ Error: jwcrypto is not installed")
    print("   Install it with: pip install jwcrypto")
    sys.exit(1)


def main():
    # Get output directory from command line or use default
    output_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "keys")
    output_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"✅ Output directory: {output_dir.absolute()}")
    print("\n🔐 Generating RSA 2048-bit key pair for LINE JWT...\n")
    
    try:
        # Generate key pair according to LINE documentation
        # kty: RSA, alg: RS256, use: sig, size: 2048
        key = jwk.JWK.generate(kty='RSA', alg='RS256', use='sig', size=2048)
        
        # Export keys
        private_key = key.export_private()
        public_key = key.export_public()
        
        # Parse JSON strings to objects for formatting
        private_key_obj = json.loads(private_key)
        public_key_obj = json.loads(public_key)
        
        # Remove 'kid' from public key (LINE docs say public key should NOT have kid)
        # The kid is assigned by LINE when you register the public key
        if 'kid' in public_key_obj:
            del public_key_obj['kid']
        
        # File paths
        private_key_path = output_dir / 'private-key.json'
        public_key_path = output_dir / 'public-key.json'
        
        # Save private key in JWK format (recommended by LINE)
        with open(private_key_path, 'w') as f:
            json.dump(private_key_obj, f, indent=2)
        print(f"✅ Private key (JWK) saved to: {private_key_path.absolute()}")
        
        # Save public key in JWK format (for registration in LINE Console)
        with open(public_key_path, 'w') as f:
            json.dump(public_key_obj, f, indent=2)
        print(f"✅ Public key (JWK) saved to: {public_key_path.absolute()}")
        
        print("\n📋 Next Steps:")
        print("1. Register the public key in LINE Developers Console:")
        print(f"   - Open: {public_key_path.absolute()}")
        print("   - Copy the entire JSON content")
        print("   - Go to: https://developers.line.biz/console/")
        print("   - Channel Settings → Basic settings → Assertion signing key")
        print("   - Click 'Register a public key' and paste the JSON")
        print("   - Copy the Key ID (kid) that LINE returns")
        print("\n2. Add to your .env file:")
        print(f"   LINE_PRIVATE_KEY_PATH={private_key_path.relative_to(Path.cwd())}")
        print("   LINE_KEY_ID=<paste_the_kid_from_line_here>")
        print("\n✨ Key generation complete!")
        
    except Exception as error:
        print(f"\n❌ Error generating keys: {error}")
        sys.exit(1)


if __name__ == '__main__':
    main()

