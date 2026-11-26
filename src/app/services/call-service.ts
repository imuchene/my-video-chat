import { inject, Service } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { Peer, MediaConnection, PeerJSOption, PeerError } from 'peerjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { v7 as uuidv7 } from 'uuid';

@Service()
export class CallService {
  private peer: Peer;
  private mediaCall: MediaConnection;

  private localStreamBs = new BehaviorSubject<MediaStream | null>(null);
  public localStream$ = this.localStreamBs.asObservable();
  private remoteStreamBs = new BehaviorSubject<MediaStream | null>(null);
  public remoteStream$ = this.remoteStreamBs.asObservable();

  private isCallStartedBs = new Subject<boolean>();
  public isCallStarted$ = this.isCallStartedBs.asObservable();
  private snackBar = inject(MatSnackBar);

  initPeer(): string {
    if (this.peer && this.peer.open) {
      return this.peer.id;
    }

    const peerJsOptions: PeerJSOption = {
      debug: 3,
      config: {
        iceServers: [
          {
            urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
          },
        ],
      },
    };

    try {
      const id = uuidv7();
      this.peer = new Peer(id, peerJsOptions);
      return id;
    } catch (error) {
      console.error(error);
      return 'no id';
    }
  }

  async establishMediaCall(remotePeerId: string) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const connection = this.peer.connect(remotePeerId);

      connection.on('error', (err) => {
        console.error(err);
        this.snackBar.open(String(err), 'Close');
      });

      this.mediaCall = this.peer.call(remotePeerId, stream);

      if (!this.mediaCall) {
        const errorMessage = 'Unable to connect to remote peer';
        this.snackBar.open(errorMessage, 'Close');
        throw new Error(errorMessage);
      }

      this.localStreamBs.next(stream);
      this.isCallStartedBs.next(true);

      this.mediaCall.on('stream', (remoteSteam: MediaStream) => {
        this.remoteStreamBs.next(remoteSteam);
      });

      this.mediaCall.on('error', (err: PeerError<string>) => {
        this.snackBar.open(String(err), 'Close');
        console.error(err);
        this.isCallStartedBs.next(false);
      });

      this.mediaCall.on('close', () => this.onCallClose());
    } catch (error) {
      console.error(error);
      this.snackBar.open(String(error), 'Close');
      this.isCallStartedBs.next(false);
    }
  }

  async enableCallAnswer() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      this.localStreamBs.next(stream);

      this.peer.on('call', async (call: MediaConnection) => {
        this.mediaCall = call;
        this.isCallStartedBs.next(true);

        this.mediaCall.answer(stream);
        this.mediaCall.on('stream', (remoteStream: MediaStream) => {
          this.remoteStreamBs.next(remoteStream);
        });

        this.mediaCall.on('error', (err: PeerError<string>) => {
          this.snackBar.open(String(err), 'Close');
          this.isCallStartedBs.next(false);
          console.error(err);
        });

        this.mediaCall.on('close', () => this.onCallClose());
      });
    } catch (error) {
      console.error(error);
      this.snackBar.open(String(error), 'Close');
      this.isCallStartedBs.next(false);
    }
  }

  private onCallClose() {
    this.remoteStreamBs.value?.getTracks().forEach((track: MediaStreamTrack) => {
      track.stop();
    });

    this.localStreamBs.value?.getTracks().forEach((track: MediaStreamTrack) => {
      track.stop();
    });

    this.snackBar.open('Call Ended', 'Close');
  }

  closeMediaCall() {
    this.mediaCall.close();
    if (!this.mediaCall) {
      this.onCallClose();
    }
    this.isCallStartedBs.next(false);
  }

  destroyPeer() {
    this.mediaCall.close();
    this.peer.disconnect();
    this.peer.destroy();
  }
}
