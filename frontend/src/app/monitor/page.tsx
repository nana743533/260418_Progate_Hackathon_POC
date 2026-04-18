"use client";

import { useEffect, useRef, useCallback } from "react";
import { generateClient } from "aws-amplify/api";
import { configureAmplify } from "@/lib/amplify-config";
import { onComment } from "@/lib/graphql";

interface Comment {
  id: string;
  content: string;
  color: string;
  createdAt: string;
}

interface FloatingComment extends Comment {
  y: number;
  x: number;
  speed: number;
}

const IVS_PLAYBACK_URL = process.env.NEXT_PUBLIC_IVS_PLAYBACK_URL;

export default function MonitorPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const commentsRef = useRef<FloatingComment[]>([]);
  const animationRef = useRef<number>(0);

  const addComment = useCallback((comment: Comment) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const lanes = 15;
    const laneHeight = canvas.height / lanes;
    const y = Math.floor(Math.random() * lanes) * laneHeight + laneHeight / 2;

    commentsRef.current.push({
      ...comment,
      x: canvas.width,
      y,
      speed: 2 + Math.random() * 2,
    });
  }, []);

  useEffect(() => {
    configureAmplify();

    const client = generateClient();
    const observable = client.graphql({ query: onComment });
    const sub = (
      observable as unknown as {
        subscribe: (handlers: {
          next: (value: { data: { onComment: Comment } }) => void;
        }) => { unsubscribe: () => void };
      }
    ).subscribe({
      next: ({ data }) => {
        addComment(data.onComment);
      },
    });

    return () => sub.unsubscribe();
  }, [addComment]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.font = "bold 36px sans-serif";
      ctx.textBaseline = "middle";

      commentsRef.current = commentsRef.current.filter((c) => {
        c.x -= c.speed;
        const textWidth = ctx.measureText(c.content).width;
        if (c.x + textWidth < 0) return false;

        ctx.strokeStyle = "rgba(0,0,0,0.8)";
        ctx.lineWidth = 4;
        ctx.strokeText(c.content, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.content, c.x, c.y);
        return true;
      });

      animationRef.current = requestAnimationFrame(render);
    };
    animationRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      {IVS_PLAYBACK_URL && (
        <video
          autoPlay
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src={IVS_PLAYBACK_URL} type="application/x-mpegURL" />
        </video>
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
