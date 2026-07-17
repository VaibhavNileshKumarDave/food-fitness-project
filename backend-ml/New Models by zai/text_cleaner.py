        for bbox, text, confidence in results:
            if confidence >= 0.40:  # Biju kacharu text ne ignore karo
                x = bbox[0][0]
                y = bbox[0][1]
                filtered.append((y, x, text))

just aartlo change krva no chhe
