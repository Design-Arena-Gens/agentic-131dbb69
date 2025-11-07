import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

interface YouTubeVideoInfo {
  title: string;
  description: string;
  channelTitle: string;
  tags?: string[];
}

async function getVideoInfo(videoUrl: string): Promise<YouTubeVideoInfo | null> {
  try {
    const videoId = extractVideoId(videoUrl);
    if (!videoId) return null;

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new Error('YouTube API key not configured');
    }

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`
    );

    const data = await response.json();

    if (data.items && data.items.length > 0) {
      const video = data.items[0].snippet;
      return {
        title: video.title,
        description: video.description,
        channelTitle: video.channelTitle,
        tags: video.tags || [],
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching video info:', error);
    return null;
  }
}

async function getChannelVideos(channelUrl: string, maxResults: number = 10): Promise<YouTubeVideoInfo[]> {
  try {
    const channelId = await extractChannelId(channelUrl);
    if (!channelId) return [];

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new Error('YouTube API key not configured');
    }

    const searchResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=${maxResults}&order=date&type=video&key=${apiKey}`
    );

    const searchData = await searchResponse.json();

    if (searchData.items) {
      const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');

      const videosResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoIds}&key=${apiKey}`
      );

      const videosData = await videosResponse.json();

      return videosData.items.map((video: any) => ({
        title: video.snippet.title,
        description: video.snippet.description,
        channelTitle: video.snippet.channelTitle,
        tags: video.snippet.tags || [],
      }));
    }

    return [];
  } catch (error) {
    console.error('Error fetching channel videos:', error);
    return [];
  }
}

async function extractChannelId(channelUrl: string): Promise<string | null> {
  try {
    const handleMatch = channelUrl.match(/@([^\/]+)/);
    if (!handleMatch) return null;

    const handle = handleMatch[1];
    const apiKey = process.env.YOUTUBE_API_KEY;

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${handle}&type=channel&key=${apiKey}`
    );

    const data = await response.json();

    if (data.items && data.items.length > 0) {
      return data.items[0].snippet.channelId;
    }

    return null;
  } catch (error) {
    console.error('Error extracting channel ID:', error);
    return null;
  }
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }

  return null;
}

function extractHashtags(text: string): string[] {
  const hashtags = text.match(/#[a-zA-Z0-9_]+/g) || [];
  return Array.from(new Set(hashtags));
}

export async function POST(request: NextRequest) {
  try {
    const { referenceChannels, targetVideo } = await request.json();

    if (!referenceChannels || !Array.isArray(referenceChannels) || referenceChannels.length === 0) {
      return NextResponse.json(
        { error: 'Please provide at least one reference channel' },
        { status: 400 }
      );
    }

    if (!targetVideo) {
      return NextResponse.json(
        { error: 'Please provide a target video URL' },
        { status: 400 }
      );
    }

    const targetVideoInfo = await getVideoInfo(targetVideo);
    if (!targetVideoInfo) {
      return NextResponse.json(
        { error: 'Could not fetch target video information' },
        { status: 400 }
      );
    }

    const channelAnalyses = [];
    for (const channelUrl of referenceChannels) {
      const videos = await getChannelVideos(channelUrl, 10);
      if (videos.length > 0) {
        channelAnalyses.push({
          channelUrl,
          videos,
        });
      }
    }

    if (channelAnalyses.length === 0) {
      return NextResponse.json(
        { error: 'Could not fetch information from reference channels' },
        { status: 400 }
      );
    }

    const analysisPrompt = `You are a YouTube SEO expert. Analyze the following reference channels and their video patterns, then create optimized SEO content for the target video.

REFERENCE CHANNELS ANALYSIS:
${channelAnalyses.map((analysis, idx) => `
Channel ${idx + 1}: ${analysis.channelUrl}
Recent Videos:
${analysis.videos.map((video, vidIdx) => `
Video ${vidIdx + 1}:
Title: ${video.title}
Description: ${video.description.substring(0, 500)}...
Tags: ${video.tags?.join(', ') || 'None'}
Hashtags: ${extractHashtags(video.description).join(', ') || 'None'}
`).join('\n')}
`).join('\n---\n')}

TARGET VIDEO TO OPTIMIZE:
Title: ${targetVideoInfo.title}
Description: ${targetVideoInfo.description}
Channel: ${targetVideoInfo.channelTitle}
Current Tags: ${targetVideoInfo.tags?.join(', ') || 'None'}

TASK:
1. First, analyze the patterns in the reference channels:
   - What title structures do they use? (clickbait elements, emoji usage, capitalization, length)
   - What description formats do they follow? (structure, length, link placement, call-to-actions)
   - What types of tags do they use? (broad vs specific, branded vs generic)
   - What hashtags do they consistently use?

2. Then, create optimized SEO content for the target video by applying the same patterns:
   - An optimized title (following the reference channels' style)
   - An optimized description (following the reference channels' structure and style)
   - 10-15 relevant tags (mix of specific and broad terms)
   - 5-10 hashtags (following the reference channels' hashtag strategy)

Respond in this exact JSON format:
{
  "analysis": "Brief analysis of the reference channels' SEO patterns and strategies (2-3 paragraphs)",
  "result": {
    "title": "Optimized title here",
    "description": "Full optimized description here",
    "tags": ["tag1", "tag2", "tag3", ...],
    "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", ...]
  }
}`;

    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: analysisPrompt,
        },
      ],
    });

    const responseText = message.content[0].type === 'text' ? message.content[0].text : '';

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const result = JSON.parse(jsonMatch[0]);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error in analyze API:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred during analysis' },
      { status: 500 }
    );
  }
}
