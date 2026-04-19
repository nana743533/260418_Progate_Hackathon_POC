#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { CommentOverlayStack } from "../lib/comment-overlay-stack";

const app = new cdk.App();
new CommentOverlayStack(app, "CommentOverlayStack", {
  env: {
    account: "345288400903",
    region: "ap-northeast-1",
  },
});
