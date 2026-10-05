import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ContactMessageRequest, ContactMessageResponse } from '../models/contact.model';
import { ApiResponse } from '@/app/features/shop/services/catalog.service';

@Injectable({
    providedIn: 'root'
})
export class ContactService extends BaseApiService {

    sendMessage(request: ContactMessageRequest): Observable<ApiResponse<ContactMessageResponse>> {
        return this.post<ApiResponse<ContactMessageResponse>>('/public/contact', request);
    }
}
