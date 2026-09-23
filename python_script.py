import os
import csv
import time
import requests

# 1. Use the highly stable primary global endpoint
url = "https://world.openfoodfacts.org/api/v2/search"

params = {
    "countries_tags": "india",             # Standard query tag logic for India context
    "fields": "code,product_name,brands",  # Minimize package sizes to prevent server strain
    "page_size": 100,
    "page": 1
}

# 2. Modern browser agent identity to bypass aggressive server firewalls
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

output_file = "live_off_india_barcodes.csv"
file_exists = os.path.isfile(output_file)

print(f"Connecting to stable Open Food Facts database and appending to '{output_file}'...")

with open(output_file, "a", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)

    if not file_exists:
        writer.writerow(["barcode", "product_name", "brand"])

    # Loop pages to extract around 100-200 distinct items safely
    for page in range(1, 4):
        params["page"] = page

        # Retry logic loop for handling temporary 503 drops
        retries = 3
        delay = 2
        success = False

        while retries > 0:
            try:
                response = requests.get(url, params=params, headers=headers, timeout=15)

                if response.status_code == 200:
                    try:
                        data = response.json()
                    except ValueError:
                        print(f" -> Page {page} Error: Server responded with text strings rather than JSON data structure.")
                        break

                    products = data.get("products", [])
                    written_count = 0

                    for prod in products:
                        barcode = prod.get("code", "").strip()
                        name = prod.get("product_name", "Unknown Product").strip()
                        brand = prod.get("brands", "Unknown Brand").strip()

                        # Filter out internal/corrupted structural data values
                        if barcode and len(barcode) >= 8:
                            if not (barcode.startswith("200") or barcode.startswith("3")):
                                writer.writerow([barcode, name, brand])
                                written_count += 1

                    print(f" -> Page {page}: Successfully appended {written_count} real items.")
                    success = True
                    break  # Break retry loop, move to next page

                elif response.status_code == 503:
                    print(f" -> Page {page}: Server busy (503). Retrying in {delay} seconds... ({retries-1} attempts left)")
                    time.sleep(delay)
                    delay *= 2  # Exponential backoff
                    retries -= 1
                else:
                    print(f" -> Page {page} Error: Received HTTP status code {response.status_code}")
                    break

            except requests.exceptions.RequestException as e:
                print(f" -> Connection error on page {page}: {e}. Retrying...")
                time.sleep(delay)
                retries -= 1

        if not success:
            print(f"Skipping page {page} due to persistent connection failures.")
            break

print(f"\nExecution finished! Open '{output_file}' to review your accumulated dataset.")
