<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('friendships', function (Blueprint $table) {
            // Le demandeur partage-t-il sa position avec le destinataire ?
            $table->boolean('requester_shares')->default(false)->after('status');
            // Le destinataire partage-t-il sa position avec le demandeur ?
            $table->boolean('addressee_shares')->default(false)->after('requester_shares');
        });
    }

    public function down(): void
    {
        Schema::table('friendships', function (Blueprint $table) {
            $table->dropColumn(['requester_shares', 'addressee_shares']);
        });
    }
};