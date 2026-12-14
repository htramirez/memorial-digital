import tempfile
import unittest
import json
from pathlib import Path

from build import generate_manifest, scan_images


class ScanImagesTests(unittest.TestCase):
    def test_scans_extensions_and_sorts_year_and_number_without_guessing_year(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            assets = Path(temporary_directory)
            for filename in (
                '02 2022.jpg',
                '01 (cópia) 2022.PNG',
                '03 2026.webp',
                '1.jpeg',
                'not-an-image.txt'
            ):
                (assets / filename).touch()

            images = scan_images(assets)

        self.assertEqual(
            [(image['filename'], image['year'], image['number']) for image in images],
            [
                ('01 (cópia) 2022.PNG', '2022', 1),
                ('02 2022.jpg', '2022', 2),
                ('03 2026.webp', '2026', 3),
                ('1.jpeg', None, 1)
            ]
        )

    def test_scans_all_images_without_a_per_year_limit(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            assets = Path(temporary_directory)
            for number in range(1, 31):
                (assets / f'{number:02} 2026.jpeg').touch()

            images = scan_images(assets)

        self.assertEqual(len(images), 30)
        self.assertTrue(all(image['year'] == '2026' for image in images))

    def test_manifest_includes_photos_added_before_the_next_build(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            assets = root / 'assets'
            assets.mkdir()
            manifest = assets / 'photo-manifest.json'
            (assets / '01 2022.jpeg').touch()
            generate_manifest(assets, manifest)

            (assets / '03 2022.jpg').touch()
            images = generate_manifest(assets, manifest)
            saved_manifest = json.loads(manifest.read_text(encoding='utf-8'))

        self.assertEqual(
            [image['filename'] for image in images if image['year'] == '2022'],
            ['01 2022.jpeg', '03 2022.jpg']
        )
        self.assertEqual(saved_manifest['images'], images)


if __name__ == '__main__':
    unittest.main()
