#!/usr/bin/env python3
"""Attach a published CloudFront Function as the default viewer-request handler."""
from __future__ import print_function

import json
import sys

cfg = json.load(open("/tmp/cf-dist.json"))
dist = cfg["DistributionConfig"]
arn = open("/tmp/cf-func-arn.txt").read().strip()
behavior = dist["DefaultCacheBehavior"]
assoc = behavior.get("FunctionAssociations") or {"Quantity": 0, "Items": []}
items = [i for i in (assoc.get("Items") or []) if i.get("EventType") != "viewer-request"]
items.append({"EventType": "viewer-request", "FunctionARN": arn})
behavior["FunctionAssociations"] = {"Quantity": len(items), "Items": items}
json.dump(dist, open("/tmp/cf-dist-config.json", "w"))
open("/tmp/cf-dist-etag.txt", "w").write(cfg["ETag"])
print("Prepared distribution config for", arn)
sys.exit(0)
