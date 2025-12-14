<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class UniversalMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $emailType,
        public array $data = [],
        public string $subject = 'Notification'
    ) {
    }

    public function build()
    {
        return $this->subject($this->subject)
                    ->view('emails.notification')
                    ->with([
                        'content' => $this->data['content'] ?? '',
                        'subject' => $this->subject,
                    ]);
    }
}