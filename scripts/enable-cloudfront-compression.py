#!/usr/bin/env python3
"""Enable CloudFront compression on the UI distribution.

The Angular app is stored uncompressed in S3. Viewers only get gzip/br when
the cache behavior has Compress=true and the cache policy allows compressed
encodings. This script is run from CircleCI after the other distribution
updates.
"""
from __future__ import print_function

import json
import subprocess
import sys
import time

MANAGED_POLICIES = set([
    "658327ea-f89d-4fab-a63d-7e88639e58f6",  # CachingOptimized
    "4135ea2d-6df8-44a3-9df3-4b5a84be39ad",  # CachingDisabled
    "b2884449-e4de-46a7-ac36-70bc7f1ddd6d",  # CachingOptimizedForUncompressedObjects
    "2e54312d-136d-493c-8eb9-b001f22f67d2",  # Amplify
    "08627262-05a9-4f76-9ded-b50ca2e3a84f",  # Elemental-MediaPackage
])
UNCOMPRESSED_POLICY = "b2884449-e4de-46a7-ac36-70bc7f1ddd6d"
OPTIMIZED_POLICY = "658327ea-f89d-4fab-a63d-7e88639e58f6"


def aws_json(args):
    out = subprocess.check_output(["aws"] + args)
    if not out:
        return {}
    return json.loads(out)


def aws_call(args):
    subprocess.check_call(["aws"] + args)


def behaviors(cfg):
    yield "DefaultCacheBehavior", cfg["DefaultCacheBehavior"]
    items = (cfg.get("CacheBehaviors") or {}).get("Items") or []
    for i, behavior in enumerate(items):
        yield "CacheBehaviors[%d]" % i, behavior


def enable_behavior_compression(cfg):
    changed = False
    policy_ids = set()
    for name, behavior in behaviors(cfg):
        print("%s Compress=%s CachePolicyId=%s ForwardedValues=%s" % (
            name,
            behavior.get("Compress"),
            behavior.get("CachePolicyId"),
            "ForwardedValues" in behavior,
        ))
        if not behavior.get("Compress"):
            behavior["Compress"] = True
            changed = True
            print("Enabled Compress on", name)
        policy_id = behavior.get("CachePolicyId")
        if policy_id == UNCOMPRESSED_POLICY:
            behavior["CachePolicyId"] = OPTIMIZED_POLICY
            policy_id = OPTIMIZED_POLICY
            changed = True
            print("Switched", name, "from CachingOptimizedForUncompressedObjects to CachingOptimized")
        if policy_id:
            policy_ids.add(policy_id)
        elif "ForwardedValues" in behavior:
            print(name, "uses legacy cache settings; Compress=true can gzip, brotli needs a cache policy")
    return changed, policy_ids


def enable_custom_policy_encodings(policy_id):
    if policy_id in MANAGED_POLICIES:
        print("Leaving managed cache policy unchanged:", policy_id)
        return
    raw = aws_json(["cloudfront", "get-cache-policy", "--id", policy_id])
    policy = raw["CachePolicy"]["CachePolicyConfig"]
    params = policy.setdefault("ParametersInCacheKeyAndForwardedToOrigin", {})
    gzip_on = bool(params.get("EnableAcceptEncodingGzip"))
    br_on = bool(params.get("EnableAcceptEncodingBrotli"))
    print("Custom cache policy", policy_id, "gzip=", gzip_on, "brotli=", br_on)
    if gzip_on and br_on:
        return
    params["EnableAcceptEncodingGzip"] = True
    params["EnableAcceptEncodingBrotli"] = True
    path = "/tmp/cf-cache-policy-%s.json" % policy_id
    with open(path, "w") as fh:
        json.dump(policy, fh)
    aws_call([
        "cloudfront", "update-cache-policy",
        "--id", policy_id,
        "--if-match", raw["ETag"],
        "--cache-policy-config", "file://" + path,
    ])
    print("Enabled gzip and brotli on cache policy", policy_id)


def update_distribution(dist_id):
    last_error = None
    for attempt in range(1, 9):
        try:
            raw = aws_json(["cloudfront", "get-distribution-config", "--id", dist_id])
            cfg = raw["DistributionConfig"]
            changed, policy_ids = enable_behavior_compression(cfg)
            if changed:
                path = "/tmp/cf-compress-config.json"
                with open(path, "w") as fh:
                    json.dump(cfg, fh)
                aws_call([
                    "cloudfront", "update-distribution",
                    "--id", dist_id,
                    "--if-match", raw["ETag"],
                    "--distribution-config", "file://" + path,
                ])
                print("Updated distribution", dist_id, "to compress responses")
            else:
                print("Distribution", dist_id, "already compresses responses")
            return policy_ids
        except subprocess.CalledProcessError as err:
            last_error = err
            print("CloudFront compression update attempt", attempt, "failed; retrying")
            time.sleep(15)
    raise last_error


def main():
    dist_id = sys.argv[1] if len(sys.argv) > 1 else "E3SP3XCFM7I566"
    policy_ids = update_distribution(dist_id)
    for policy_id in sorted(policy_ids):
        enable_custom_policy_encodings(policy_id)
    print("CloudFront compression is enabled for", dist_id)


if __name__ == "__main__":
    main()
