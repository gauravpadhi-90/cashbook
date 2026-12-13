# The app's signing key, worked out from one secret word (the repository secret
# ANDROID_SIGNING_SEED, which only the owner knows), so the key itself is never stored anywhere.
# cert.pem beside this file is the public half: the first build on main after the secret is added
# writes it and saves it to the repository; every later build must match it, or phones refuse the
# update.
#   python3 key.py key   -> writes key.pem (private, only inside the build) and checks cert.pem
#   python3 key.py cert  -> writes cert.pem (done once, by the build)
import datetime
import hashlib
import hmac
import os
import sys

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID

here = os.path.dirname(os.path.abspath(__file__))
seed = os.environ.get('ANDROID_SIGNING_SEED', '').strip()
if len(seed) < 24:
    sys.exit('ANDROID_SIGNING_SEED is missing or too short')

N = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551  # order of P-256
d = int.from_bytes(hmac.new(seed.encode(), b'tashi-jobcard-signing-v1', hashlib.sha512).digest(), 'big') % (N - 1) + 1
key = ec.derive_private_key(d, ec.SECP256R1())
pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)

if sys.argv[1:] == ['cert']:
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Tashi Creation'), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Tashi Creation'), x509.NameAttribute(NameOID.COUNTRY_NAME, 'IN')])
    start = datetime.datetime(2026, 12, 1, tzinfo=datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(int.from_bytes(hashlib.sha256(pub).digest()[:16], 'big'))
        .not_valid_before(start)
        .not_valid_after(start + datetime.timedelta(days=365 * 35))
        .sign(key, hashes.SHA256())
    )
    open(os.path.join(here, 'cert.pem'), 'wb').write(cert.public_bytes(serialization.Encoding.PEM))
    print('cert.pem written')
elif sys.argv[1:2] == ['key']:
    cert = x509.load_pem_x509_certificate(open(os.path.join(here, 'cert.pem'), 'rb').read())
    if cert.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo) != pub:
        sys.exit('ANDROID_SIGNING_SEED does not match cert.pem')
    out = sys.argv[2] if len(sys.argv) > 2 else 'key.pem'
    fd = os.open(out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    os.write(fd, key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    os.close(fd)
    print('key matches cert.pem')
else:
    sys.exit('usage: key.py key|cert')
