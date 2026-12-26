import {Injectable} from '@angular/core';
import {environment} from '../../environments/environment';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Observable, throwError, from} from 'rxjs';
import {map, catchError, switchMap} from 'rxjs/operators';
import {User} from '../models/User';
import {Profile} from '../models/Profile';
import {Photo} from '../models/Photo';
import {PhotoCrop} from '../models/PhotoCrop';
import {AuthService} from './auth.service';
import {AuthContext} from '../models/AuthContext';
import {MatSnackBar} from '@angular/material/snack-bar';

@Injectable()
export class PhotoService {
  private apiUrl = environment.apiUrl + '/photos';
  user: User;

  supportedMimeTypes: Array<string> = ['image/jpeg', 'image/png'];
  maxFileSizeMB = 15;
  // Phone-camera photos are routinely 4000px+ / several MB. The API
  // (single t2.micro) decodes and resizes server-side, which can OOM /
  // time out on full-size camera images ("Server error" on join).
  // Downscale in the browser first: profile photos are displayed at
  // 500px (large) / 191px (medium), so 1600px is plenty for cropping.
  private maxDimension = 1600;
  private jpegQuality = 0.85;

  constructor(private http: HttpClient,
    private authService: AuthService,
    private snackBar: MatSnackBar) {
  }

  uploadPhoto(file: File): Observable<Photo> {
    if (!file) {
      return throwError('No file selected');
    } else if (this.supportedMimeTypes.indexOf(file.type) === -1) {
      return throwError('Please choose a JPEG or PNG photo. If your camera saved HEIC, pick a JPEG instead.');
    } else if (file.size > this.maxFileSizeMB * 1024 * 1024) {
      return throwError(`File exceeds maximum size of ${this.maxFileSizeMB}MB`);
    }

    const headers = new HttpHeaders({
      'authorization': this.authService.getAuthContextFromLocal().token
    });

    return from(this.prepareForUpload(file)).pipe(
      switchMap((prepared: File) => {
        const formData = new FormData();
        formData.append('file', prepared);
        return this.http.post(`${this.apiUrl}`, formData, {headers: headers});
      }),
      map(this.extractData),
      catchError((this.handleError))
    );
  }

  /**
   * Resize/compress large (camera) photos before upload, honouring EXIF
   * orientation so portrait phone photos are not sideways. Falls back to
   * the original file if the browser cannot decode/resize it and it is
   * already reasonably small; otherwise surfaces a friendly error.
   */
  private async prepareForUpload(file: File): Promise<File> {
    try {
      const bitmap = await this.decode(file);
      const scale = Math.min(1, this.maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('canvas unavailable');
      }
      ctx.drawImage(bitmap as any, 0, 0, width, height);
      if ((bitmap as any).close) {
        (bitmap as any).close();
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', this.jpegQuality));
      if (!blob) {
        throw new Error('encode failed');
      }
      // Re-encoding also strips EXIF (incl. GPS) from camera photos.
      return new File([blob], 'photo.jpg', {type: 'image/jpeg'});
    } catch (e) {
      if (file.size <= 2 * 1024 * 1024) {
        return file;
      }
      throw 'That photo could not be processed. Please try a smaller JPEG photo.';
    }
  }

  private async decode(file: File): Promise<any> {
    const w: any = window as any;
    if (w.createImageBitmap) {
      try {
        // imageOrientation: 'from-image' applies EXIF rotation (Chrome/Android).
        return await w.createImageBitmap(file, {imageOrientation: 'from-image'});
      } catch (e) {
        return await w.createImageBitmap(file);
      }
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = (err) => { URL.revokeObjectURL(url); reject(err); };
      img.src = url;
    });
  }

  setProfilePhoto(photoId: number): Observable<Photo> {
    return this.http
          .put<Photo>(`${this.apiUrl}/${photoId}/profile`, null, {headers: this.getHeaders()})
          .pipe(map(this.extractData), catchError((this.handleError)));

  }

    deletePhoto(photoId: number): Observable<void> {
      return this.http
          .delete(`${this.apiUrl}/${photoId}`, {headers: this.getHeaders()})
          .pipe(map(this.extractData), catchError((this.handleError)));
  }

  cropPhoto(photoId: number, x: number, y: number, width: number, height: number): Observable<Photo> {
    const photoCrop = new PhotoCrop();
    photoCrop.x = x;
    photoCrop.y = y;
    photoCrop.width = width;
    photoCrop.height = height;

    return this.http
      .put(`${this.apiUrl}/${photoId}/crop`, JSON.stringify(photoCrop), {headers: this.getHeaders()})
      .pipe(map(this.extractData), catchError((this.handleError)));

  }

  private extractData(res: any) {
    return res;
  }

  private handleError(error: any) {
    if (typeof error === 'string') {
      return throwError(error);
    }
    if (error?.status === 413) {
      return throwError('Photo is too large. Please try a smaller photo.');
    }
    if (error?.status >= 500) {
      return throwError('Photo upload failed on the server. Please try again, or choose a smaller photo.');
    }

    if(error.error) {
      error = error.error;
        }

    const errMsg = (error && error.message) ? error.message :
      error.status ? `${error.status} - ${error.statusText}` : 'Server error';

    return throwError(errMsg);
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type':  'application/json',
      'authorization': this.authService.getAuthContextFromLocal().token
    });
  }

}
