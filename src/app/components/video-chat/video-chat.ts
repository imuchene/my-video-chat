import { AsyncPipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { filter, Observable, of, switchMap } from 'rxjs';
import { CallService } from '../../services/call-service';
import { DialogData } from '../../interfaces/dialog-data.interface';
import { CallinfoDialog } from '../callinfo-dialog/callinfo-dialog';

@Component({
  imports: [MatButtonModule, AsyncPipe],
  selector: 'app-video-chat',
  styleUrl: './video-chat.scss',
  templateUrl: './video-chat.html',
})
export class VideoChat implements OnInit, OnDestroy {
  private callService = inject(CallService);
  public dialog = inject(MatDialog);

  isCallStarted$: Observable<boolean>;
  private peerId: string;

  @ViewChild('localVideo') localVideo: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteVideo: ElementRef<HTMLVideoElement>;

  constructor() {
    this.isCallStarted$ = this.callService.isCallStarted$;
    this.peerId = this.callService.initPeer();
  }

  ngOnInit(): void {
    this.callService.localStream$
      .pipe(filter((res) => !!res))
      .subscribe((stream) => (this.localVideo.nativeElement.srcObject = stream));
    this.callService.remoteStream$
      .pipe(filter((res) => !!res))
      .subscribe((stream) => (this.remoteVideo.nativeElement.srcObject = stream));
  }

  ngOnDestroy(): void {
    this.callService.destroyPeer();
  }

  showModal(joinCall: boolean): void {
    const dialogData: DialogData = joinCall ? { peerId: '', joinCall: true } : { peerId: this.peerId, joinCall: false };

    const dialogRef = this.dialog.open(CallinfoDialog, {
      width: '250px',
      data: dialogData,
    });

    dialogRef
      .afterClosed()
      .pipe(
        switchMap((peerId) =>
          joinCall ? of(this.callService.establishMediaCall(peerId)) : of(this.callService.enableCallAnswer()),
        ),
      )
      .subscribe(() => {
        return {};
      });
  }

  endCall(): void {
    this.callService.closeMediaCall();
  }
}
