import re
import sys
import xml.etree.ElementTree as ET

path, mode, value = sys.argv[1:]
nodes = list(ET.parse(path).iter("node"))
if any(n.attrib.get("text", "").startswith("Proef mislukt:") for n in nodes):
    for node in nodes:
        if node.attrib.get("text", "").startswith("Proef mislukt:"):
            print(node.attrib["text"], file=sys.stderr)
    sys.exit(2)

if mode == "receipt":
    node = next((n for n in nodes if n.attrib.get("text", "").startswith("Ontvangstbewijs: ")), None)
else:
    node = next((n for n in nodes if n.attrib.get("text") == value), None)
if node is None:
    sys.exit(1)
if mode == "receipt":
    print(node.attrib["text"])
elif mode == "tap":
    assert node.attrib.get("enabled") == "true"
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.attrib["bounds"]))
    print((x1 + x2) // 2, (y1 + y2) // 2)
