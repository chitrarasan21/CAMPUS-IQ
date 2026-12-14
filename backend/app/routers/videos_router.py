import re
from datetime import datetime
from typing import Dict, List, Optional
from urllib.parse import parse_qs, urlparse

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User, VideoLesson, VideoProgress

router = APIRouter(prefix="/api/videos", tags=["videos"])

VALID_MODULE_IDS = (
    "qpa",
    "growth_card",
    "coe_growth",
    "hackathon",
    "coins",
    "mentor",
    "cat",
    "mat",
)

MODULE_LABELS: Dict[str, str] = {
    "qpa": "01 · My QPA",
    "growth_card": "02 · Growth Card",
    "coe_growth": "03 · COE Growth",
    "hackathon": "04 · Hackathon Hub",
    "coins": "05 · Coins & Rewards",
    "mentor": "06 · AI Personal Mentor",
    "cat": "07 · CAT Track",
    "mat": "08 · MAT Track",
}

_YT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")


def extract_youtube_id(url_or_id: Optional[str]) -> Optional[str]:
    """Extract an 11-character YouTube video ID from standard YouTube URLs or raw IDs."""
    if not url_or_id:
        return None
    raw = url_or_id.strip()
    if not raw:
        return None
    if _YT_ID_RE.match(raw):
        return raw

    try:
        parsed = urlparse(raw)
    except Exception:
        return None

    host = (parsed.netloc or "").lower()
    path_parts = [p for p in (parsed.path or "").split("/") if p]

    if "youtu.be" in host and path_parts:
        candidate = path_parts[0]
        return candidate if _YT_ID_RE.match(candidate) else None

    if "youtube.com" in host or "youtube-nocookie.com" in host:
        qs = parse_qs(parsed.query)
        if "v" in qs and qs["v"]:
            candidate = qs["v"][0]
            return candidate if _YT_ID_RE.match(candidate) else None
        if len(path_parts) >= 2 and path_parts[0] in {"embed", "live", "shorts", "v"}:
            candidate = path_parts[1]
            return candidate if _YT_ID_RE.match(candidate) else None

    return None


def resolve_video_media(youtube_url: str, thumbnail_url: str = "") -> Dict[str, Optional[str]]:
    """Derive normalized YouTube ID, watch URL, embed URL, and official thumbnail URL."""
    vid = extract_youtube_id(youtube_url)
    if not vid:
        return {
            "youtube_video_id": None,
            "youtube_url": youtube_url.strip() if youtube_url else "",
            "thumbnail_url": thumbnail_url.strip() if thumbnail_url else "",
            "embed_url": None,
        }
    official_thumb = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
    return {
        "youtube_video_id": vid,
        "youtube_url": f"https://www.youtube.com/watch?v={vid}",
        "thumbnail_url": thumbnail_url.strip() or official_thumb,
        "embed_url": f"https://www.youtube.com/embed/{vid}?rel=0",
    }


def serialize_video(video: VideoLesson, progress: Optional[VideoProgress] = None) -> dict:
    vid = video.youtube_video_id
    embed_url = f"https://www.youtube.com/embed/{vid}?rel=0" if vid else None
    thumb = video.thumbnail_url or (f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg" if vid else "")
    return {
        "id": video.id,
        "module_id": video.module_id,
        "lesson_type": video.lesson_type,
        "category": video.category,
        "title": video.title,
        "description": video.description,
        "youtube_url": video.youtube_url or "",
        "youtube_video_id": vid,
        "embed_url": embed_url,
        "thumbnail_url": thumb,
        "duration": video.duration or "",
        "difficulty": video.difficulty,
        "source_label": video.source_label or "",
        "is_official_college": bool(video.is_official_college),
        "practice_resources": video.practice_resources_json or [],
        "sort_order": video.sort_order or 0,
        "completed": bool(progress.completed) if progress else False,
        "watch_seconds": progress.watch_seconds if progress else 0,
        "last_watched_at": progress.last_watched_at.isoformat() if progress and progress.last_watched_at else None,
        "completed_at": progress.completed_at.isoformat() if progress and progress.completed_at else None,
        "is_watched": progress is not None,
    }


def compute_module_video_summary(
    videos: List[VideoLesson],
    progress_by_vid: Dict[int, VideoProgress],
) -> dict:
    total_videos = len(videos)
    completed_videos = sum(1 for v in videos if progress_by_vid.get(v.id) and progress_by_vid[v.id].completed)
    available_videos = sum(1 for v in videos if bool(v.youtube_video_id))
    pct = round((completed_videos / total_videos) * 100, 1) if total_videos > 0 else 0.0

    watched_pairs = [
        (v, progress_by_vid[v.id])
        for v in videos
        if v.id in progress_by_vid and progress_by_vid[v.id].last_watched_at is not None
    ]
    watched_pairs.sort(key=lambda pair: pair[1].last_watched_at, reverse=True)
    recently_watched = [serialize_video(v, p) for v, p in watched_pairs[:5]]

    # Continue learning: most recently watched incomplete video, else first incomplete video
    continue_video = None
    for v, p in watched_pairs:
        if not p.completed:
            continue_video = serialize_video(v, p)
            break
    if continue_video is None:
        for v in videos:
            p = progress_by_vid.get(v.id)
            if not p or not p.completed:
                continue_video = serialize_video(v, p)
                break

    return {
        "total_videos": total_videos,
        "available_videos": available_videos,
        "completed_videos": completed_videos,
        "completion_percent": pct,
        "recently_watched": recently_watched,
        "continue_learning": continue_video,
    }


@router.get("/module/{module_id}")
def get_module_videos(
    module_id: str,
    category: Optional[str] = None,
    difficulty: Optional[str] = None,
    lesson_type: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if module_id not in VALID_MODULE_IDS:
        raise HTTPException(status_code=404, detail="Unknown module video centre.")

    all_module_videos = (
        db.query(VideoLesson)
        .filter(VideoLesson.module_id == module_id)
        .order_by(VideoLesson.sort_order.asc(), VideoLesson.id.asc())
        .all()
    )

    progress_rows = (
        db.query(VideoProgress)
        .filter(VideoProgress.user_id == current_user.id, VideoProgress.module_id == module_id)
        .all()
    )
    progress_by_vid = {p.video_id: p for p in progress_rows}

    categories: List[str] = []
    seen_cats = set()
    for v in all_module_videos:
        if v.category not in seen_cats:
            seen_cats.add(v.category)
            categories.append(v.category)

    filtered = all_module_videos
    if category and category != "all":
        filtered = [v for v in filtered if v.category == category]
    if difficulty and difficulty != "all":
        filtered = [v for v in filtered if v.difficulty.lower() == difficulty.lower()]
    if lesson_type and lesson_type != "all":
        filtered = [v for v in filtered if v.lesson_type.lower() == lesson_type.lower()]
    if q and q.strip():
        term = q.strip().lower()
        filtered = [
            v
            for v in filtered
            if term in v.title.lower()
            or term in (v.description or "").lower()
            or term in v.category.lower()
        ]

    summary = compute_module_video_summary(all_module_videos, progress_by_vid)

    return {
        "module_id": module_id,
        "module_label": MODULE_LABELS.get(module_id, module_id),
        "categories": categories,
        "videos": [serialize_video(v, progress_by_vid.get(v.id)) for v in filtered],
        "progress": {
            "total_videos": summary["total_videos"],
            "available_videos": summary["available_videos"],
            "completed_videos": summary["completed_videos"],
            "completion_percent": summary["completion_percent"],
        },
        "recently_watched": summary["recently_watched"],
        "continue_learning": summary["continue_learning"],
    }


@router.get("/progress/summary")
def get_all_video_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    all_videos = (
        db.query(VideoLesson)
        .order_by(VideoLesson.module_id.asc(), VideoLesson.sort_order.asc(), VideoLesson.id.asc())
        .all()
    )
    progress_rows = (
        db.query(VideoProgress)
        .filter(VideoProgress.user_id == current_user.id)
        .all()
    )
    progress_by_vid = {p.video_id: p for p in progress_rows}

    by_module: Dict[str, List[VideoLesson]] = {m: [] for m in VALID_MODULE_IDS}
    for v in all_videos:
        if v.module_id in by_module:
            by_module[v.module_id].append(v)

    modules_summary = []
    for mod_id in VALID_MODULE_IDS:
        mod_videos = by_module[mod_id]
        mod_sum = compute_module_video_summary(mod_videos, progress_by_vid)
        modules_summary.append(
            {
                "module_id": mod_id,
                "module_label": MODULE_LABELS[mod_id],
                "total_videos": mod_sum["total_videos"],
                "available_videos": mod_sum["available_videos"],
                "completed_videos": mod_sum["completed_videos"],
                "completion_percent": mod_sum["completion_percent"],
                "continue_learning": mod_sum["continue_learning"],
            }
        )

    overall = compute_module_video_summary(all_videos, progress_by_vid)
    return {
        "total_videos": overall["total_videos"],
        "available_videos": overall["available_videos"],
        "completed_videos": overall["completed_videos"],
        "completion_percent": overall["completion_percent"],
        "recently_watched": overall["recently_watched"],
        "continue_learning": overall["continue_learning"],
        "by_module": modules_summary,
    }


class VideoProgressUpdate(BaseModel):
    completed: Optional[bool] = None
    watch_seconds: Optional[int] = None
    watched: Optional[bool] = True


@router.post("/{video_id}/progress")
def update_video_progress(
    video_id: int,
    payload: VideoProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    video = db.query(VideoLesson).filter(VideoLesson.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video lesson not found.")

    progress = (
        db.query(VideoProgress)
        .filter(VideoProgress.user_id == current_user.id, VideoProgress.video_id == video_id)
        .first()
    )
    now = datetime.utcnow()
    if not progress:
        progress = VideoProgress(
            user_id=current_user.id,
            video_id=video_id,
            module_id=video.module_id,
            completed=bool(payload.completed) if payload.completed is not None else False,
            watch_seconds=max(0, payload.watch_seconds or 0),
            last_watched_at=now,
            completed_at=now if payload.completed else None,
        )
        db.add(progress)
    else:
        if payload.watched:
            progress.last_watched_at = now
        if payload.watch_seconds is not None:
            progress.watch_seconds = max(progress.watch_seconds or 0, max(0, payload.watch_seconds))
        if payload.completed is not None:
            progress.completed = payload.completed
            progress.completed_at = now if payload.completed else None

    db.commit()
    db.refresh(progress)

    module_videos = (
        db.query(VideoLesson)
        .filter(VideoLesson.module_id == video.module_id)
        .order_by(VideoLesson.sort_order.asc(), VideoLesson.id.asc())
        .all()
    )
    module_progress_rows = (
        db.query(VideoProgress)
        .filter(VideoProgress.user_id == current_user.id, VideoProgress.module_id == video.module_id)
        .all()
    )
    mod_summary = compute_module_video_summary(
        module_videos, {p.video_id: p for p in module_progress_rows}
    )

    return {
        "video": serialize_video(video, progress),
        "module_progress": {
            "total_videos": mod_summary["total_videos"],
            "available_videos": mod_summary["available_videos"],
            "completed_videos": mod_summary["completed_videos"],
            "completion_percent": mod_summary["completion_percent"],
        },
        "recently_watched": mod_summary["recently_watched"],
        "continue_learning": mod_summary["continue_learning"],
    }
