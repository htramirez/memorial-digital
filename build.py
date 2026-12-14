import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
ASSETS_DIR = ROOT / 'assets'
MANIFEST_PATH = ASSETS_DIR / 'photo-manifest.json'
YEARS = {'2022', '2023', '2024', '2025', '2026'}
YEAR_PATTERN = re.compile(r'(?<!\d)(2022|2023|2024|2025|2026)(?!\d)')
IMAGE_EXTENSIONS = {'.avif', '.bmp', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'}


def natural_key(value):
    return tuple(
        (0, int(part)) if part.isdigit() else (1, part.casefold())
        for part in re.split(r'(\d+)', value)
    )


def scan_images(assets_dir):
    if not assets_dir.is_dir():
        raise FileNotFoundError(f'Pasta de imagens não encontrada: {assets_dir}')

    images = []
    for path in assets_dir.iterdir():
        if not path.is_file() or path.suffix.casefold() not in IMAGE_EXTENSIONS:
            continue

        match = YEAR_PATTERN.search(path.stem)
        number_token = next(
            (token for token in re.findall(r'\d+', path.stem) if token not in YEARS),
            None
        )
        images.append({
            'filename': path.name,
            'year': match.group(1) if match else None,
            'number': int(number_token) if number_token else None
        })

    images.sort(key=lambda image: (
        image['year'] is None,
        image['year'] or '',
        image['number'] is None,
        image['number'] if image['number'] is not None else -1,
        natural_key(image['filename'])
    ))
    return images


def generate_manifest(assets_dir=ASSETS_DIR, manifest_path=MANIFEST_PATH):
    images = scan_images(assets_dir)
    temporary_path = manifest_path.with_suffix(manifest_path.suffix + '.tmp')
    temporary_path.write_text(
        json.dumps({'images': images}, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8'
    )
    temporary_path.replace(manifest_path)
    return images


def main():
    images = generate_manifest()
    grouped = {
        year: sum(image['year'] == year for image in images)
        for year in sorted(YEARS)
    }
    unassigned = sum(image['year'] is None for image in images)
    print(f'Catálogo atualizado: {MANIFEST_PATH.relative_to(ROOT)}')
    print(', '.join(f'{year}: {count}' for year, count in grouped.items()))
    if unassigned:
        print(f'{unassigned} imagem(ns) sem ano no nome será(ão) ignorada(s) nas seções anuais.')


if __name__ == '__main__':
    main()
