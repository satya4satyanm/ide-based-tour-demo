import type { EventBus } from './EventBus.js';

/**
 * AnnotationTool provides drawing, arrows, and shapes for annotations.
 * Inspired by Screenity's annotation features.
 */
export class AnnotationTool {
  private eventBus: EventBus;
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private isDrawing: boolean = false;
  private enabled: boolean = false;
  private currentTool: 'draw' | 'arrow' | 'rectangle' | 'circle' | 'text' = 'draw';
  private startX: number = 0;
  private startY: number = 0;
  private color: string = '#3b82f6';
  private lineWidth: number = 3;

  constructor(eventBus: EventBus, enabled: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
    
    if (this.enabled) {
      this.setup();
    }
  }

  /**
   * Check if annotation tool is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined' && typeof HTMLCanvasElement !== 'undefined';
  }

  /**
   * Set up the annotation canvas
   */
  private setup(): void {
    if (!AnnotationTool.isSupported()) {
      return;
    }

    this.createCanvas();
    this.attachEventListeners();
  }

  /**
   * Create the annotation canvas overlay
   */
  private createCanvas(): void {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'tour-annotation-canvas';
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = this.enabled ? 'auto' : 'none';
    this.canvas.style.zIndex = '10004';
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    
    this.context = this.canvas.getContext('2d');
    if (this.context) {
      this.context.strokeStyle = this.color;
      this.context.lineWidth = this.lineWidth;
      this.context.lineCap = 'round';
      this.context.lineJoin = 'round';
    }
    
    document.body.appendChild(this.canvas);
    
    // Update canvas size on resize
    window.addEventListener('resize', () => {
      if (this.canvas) {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
      }
    });
  }

  /**
   * Attach mouse/touch event listeners
   */
  private attachEventListeners(): void {
    if (!this.canvas) {
      return;
    }

    this.canvas.addEventListener('mousedown', this.handleStart.bind(this));
    this.canvas.addEventListener('mousemove', this.handleMove.bind(this));
    this.canvas.addEventListener('mouseup', this.handleEnd.bind(this));
    this.canvas.addEventListener('touchstart', this.handleStart.bind(this));
    this.canvas.addEventListener('touchmove', this.handleMove.bind(this));
    this.canvas.addEventListener('touchend', this.handleEnd.bind(this));
  }

  /**
   * Handle drawing start
   */
  private handleStart(e: MouseEvent | TouchEvent): void {
    if (!this.enabled || !this.context) {
      return;
    }

    e.preventDefault();
    this.isDrawing = true;
    const point = this.getEventPoint(e);
    this.startX = point.x;
    this.startY = point.y;

    if (this.currentTool === 'draw') {
      this.context.beginPath();
      this.context.moveTo(this.startX, this.startY);
    }
  }

  /**
   * Handle drawing move
   */
  private handleMove(e: MouseEvent | TouchEvent): void {
    if (!this.enabled || !this.isDrawing || !this.context) {
      return;
    }

    e.preventDefault();
    const point = this.getEventPoint(e);

    if (this.currentTool === 'draw') {
      this.context.lineTo(point.x, point.y);
      this.context.stroke();
    }
  }

  /**
   * Handle drawing end
   */
  private handleEnd(e: MouseEvent | TouchEvent): void {
    if (!this.enabled || !this.isDrawing || !this.context) {
      return;
    }

    e.preventDefault();
    const point = this.getEventPoint(e);

    switch (this.currentTool) {
      case 'draw':
        this.context.stroke();
        break;
      case 'arrow':
        this.drawArrow(this.startX, this.startY, point.x, point.y);
        break;
      case 'rectangle':
        this.drawRectangle(this.startX, this.startY, point.x, point.y);
        break;
      case 'circle':
        this.drawCircle(this.startX, this.startY, point.x, point.y);
        break;
    }

    this.isDrawing = false;
    this.eventBus.emit('annotation:created', {
      tool: this.currentTool,
      x: this.startX,
      y: this.startY,
      endX: point.x,
      endY: point.y,
    });
  }

  /**
   * Get point coordinates from event
   */
  private getEventPoint(e: MouseEvent | TouchEvent): { x: number; y: number } {
    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
    const mouseEvent = e as MouseEvent;
    return {
      x: mouseEvent.clientX,
      y: mouseEvent.clientY,
    };
  }

  /**
   * Draw an arrow
   */
  private drawArrow(x1: number, y1: number, x2: number, y2: number): void {
    if (!this.context) {
      return;
    }

    const headlen = 15;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    this.context.beginPath();
    this.context.moveTo(x1, y1);
    this.context.lineTo(x2, y2);
    this.context.lineTo(
      x2 - headlen * Math.cos(angle - Math.PI / 6),
      y2 - headlen * Math.sin(angle - Math.PI / 6)
    );
    this.context.moveTo(x2, y2);
    this.context.lineTo(
      x2 - headlen * Math.cos(angle + Math.PI / 6),
      y2 - headlen * Math.sin(angle + Math.PI / 6)
    );
    this.context.stroke();
  }

  /**
   * Draw a rectangle
   */
  private drawRectangle(x1: number, y1: number, x2: number, y2: number): void {
    if (!this.context) {
      return;
    }

    this.context.beginPath();
    this.context.rect(
      Math.min(x1, x2),
      Math.min(y1, y2),
      Math.abs(x2 - x1),
      Math.abs(y2 - y1)
    );
    this.context.stroke();
  }

  /**
   * Draw a circle
   */
  private drawCircle(x1: number, y1: number, x2: number, y2: number): void {
    if (!this.context) {
      return;
    }

    const radius = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    this.context.beginPath();
    this.context.arc(x1, y1, radius, 0, 2 * Math.PI);
    this.context.stroke();
  }

  /**
   * Set the current tool
   * @param tool - Tool to use
   */
  setTool(tool: 'draw' | 'arrow' | 'rectangle' | 'circle' | 'text'): void {
    this.currentTool = tool;
  }

  /**
   * Set the drawing color
   * @param color - Color (hex, rgb, or named color)
   */
  setColor(color: string): void {
    this.color = color;
    if (this.context) {
      this.context.strokeStyle = color;
    }
  }

  /**
   * Set the line width
   * @param width - Line width in pixels
   */
  setLineWidth(width: number): void {
    this.lineWidth = Math.max(1, Math.min(20, width));
    if (this.context) {
      this.context.lineWidth = this.lineWidth;
    }
  }

  /**
   * Clear all annotations
   */
  clear(): void {
    if (this.context && this.canvas) {
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.eventBus.emit('annotation:cleared', {});
  }

  /**
   * Enable or disable annotation tool
   * @param enabled - Whether to enable
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.canvas) {
      this.canvas.style.pointerEvents = enabled ? 'auto' : 'none';
    }
    if (!enabled && this.isDrawing) {
      this.isDrawing = false;
    }
  }

  /**
   * Check if annotation tool is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Destroy the annotation tool
   */
  destroy(): void {
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
      this.context = null;
    }
  }
}

