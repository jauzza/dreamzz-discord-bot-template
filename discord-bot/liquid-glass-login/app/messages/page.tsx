"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Send,
  MoreVertical,
  Search,
  Paperclip,
  Smile,
  Settings,
  X,
  Upload,
  ImageIcon,
  File,
  Check,
  CheckCheck,
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface Message {
  id: number
  text: string
  sender: "user" | "other"
  timestamp: string
  status?: "sent" | "delivered" | "read"
  file?: {
    name: string
    type: string
    url: string
  }
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: "Hey! How are you doing?",
      sender: "other",
      timestamp: "10:30 AM",
    },
    {
      id: 2,
      text: "I'm doing great! Just working on some new features.",
      sender: "user",
      timestamp: "10:32 AM",
      status: "read",
    },
    {
      id: 3,
      text: "That sounds exciting! What are you building?",
      sender: "other",
      timestamp: "10:33 AM",
    },
    {
      id: 4,
      text: "A modern messaging interface with a clean dark mode design.",
      sender: "user",
      timestamp: "10:35 AM",
      status: "read",
    },
  ])

  const [newMessage, setNewMessage] = useState("")
  const [contactName, setContactName] = useState("Alex Johnson")
  const [contactImage, setContactImage] = useState("/abstract-profile.png")

  const [isTyping, setIsTyping] = useState(false)

  const [showFileUpload, setShowFileUpload] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const [showProfileSettings, setShowProfileSettings] = useState(false)
  const [profileName, setProfileName] = useState("You")
  const [profileImage, setProfileImage] = useState("/diverse-woman-portrait.png")

  useEffect(() => {
    if (newMessage.length > 0) {
      // Randomly show typing indicator from other person
      const randomDelay = Math.random() * 3000 + 2000
      const timer = setTimeout(() => {
        setIsTyping(true)
        setTimeout(() => setIsTyping(false), 3000)
      }, randomDelay)
      return () => clearTimeout(timer)
    }
  }, [newMessage])

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (newMessage.trim()) {
      const now = new Date()
      const timestamp = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })

      const newMsg: Message = {
        id: messages.length + 1,
        text: newMessage,
        sender: "user",
        timestamp,
        status: "sent",
      }

      setMessages([...messages, newMsg])
      setNewMessage("")

      setTimeout(() => {
        setMessages((prev) => prev.map((msg) => (msg.id === newMsg.id ? { ...msg, status: "delivered" } : msg)))
      }, 1000)

      setTimeout(() => {
        setMessages((prev) => prev.map((msg) => (msg.id === newMsg.id ? { ...msg, status: "read" } : msg)))
      }, 3000)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0])
    }
  }

  const handleSendFile = () => {
    if (selectedFile) {
      const now = new Date()
      const timestamp = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })

      const newMsg: Message = {
        id: messages.length + 1,
        text: `Sent ${selectedFile.name}`,
        sender: "user",
        timestamp,
        status: "sent",
        file: {
          name: selectedFile.name,
          type: selectedFile.type,
          url: URL.createObjectURL(selectedFile),
        },
      }

      setMessages([...messages, newMsg])
      setSelectedFile(null)
      setShowFileUpload(false)

      setTimeout(() => {
        setMessages((prev) => prev.map((msg) => (msg.id === newMsg.id ? { ...msg, status: "delivered" } : msg)))
      }, 1000)

      setTimeout(() => {
        setMessages((prev) => prev.map((msg) => (msg.id === newMsg.id ? { ...msg, status: "read" } : msg)))
      }, 3000)
    }
  }

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const imageUrl = URL.createObjectURL(file)
      setProfileImage(imageUrl)
    }
  }

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white">
      {/* Sidebar */}
      <div className="w-80 border-r border-white/10 bg-[#111111] flex flex-col">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold">Messages</h1>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
              onClick={() => setShowProfileSettings(true)}
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
            <Input
              placeholder="Search messages..."
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:bg-white/10 focus:border-white/20"
            />
          </div>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1">
          <div className="p-2">
            {/* Active Conversation */}
            <button className="w-full p-3 rounded-lg bg-white/10 hover:bg-white/15 transition-colors flex items-center gap-3 mb-1">
              <Avatar className="h-12 w-12 border-2 border-blue-500">
                <AvatarImage src={contactImage || "/placeholder.svg"} alt={contactName} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  {contactName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{contactName}</span>
                  <span className="text-xs text-white/50">10:35 AM</span>
                </div>
                <p className="text-sm text-white/60 truncate">
                  {isTyping ? "typing..." : "A modern messaging interface..."}
                </p>
              </div>
            </button>

            {/* Other Conversations */}
            {[
              {
                name: "Sarah Chen",
                message: "See you tomorrow!",
                time: "Yesterday",
                avatar: "/diverse-woman-portrait.png",
              },
              {
                name: "Mike Ross",
                message: "Thanks for the help!",
                time: "2 days ago",
                avatar: "/man.jpg",
              },
              {
                name: "Emma Wilson",
                message: "Let's catch up soon",
                time: "3 days ago",
                avatar: "/woman-2.jpg",
              },
            ].map((contact, i) => (
              <button
                key={i}
                className="w-full p-3 rounded-lg hover:bg-white/5 transition-colors flex items-center gap-3 mb-1"
              >
                <Avatar className="h-12 w-12">
                  <AvatarImage src={contact.avatar || "/placeholder.svg"} alt={contact.name} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-600 text-white">
                    {contact.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm text-white/90">{contact.name}</span>
                    <span className="text-xs text-white/40">{contact.time}</span>
                  </div>
                  <p className="text-sm text-white/50 truncate">{contact.message}</p>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="h-16 border-b border-white/10 bg-[#111111] flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={contactImage || "/placeholder.svg"} alt={contactName} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                {contactName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold text-sm">{contactName}</h2>
              <p className="text-xs text-white/50">{isTyping ? "typing..." : "Active now"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-4 max-w-4xl mx-auto">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                <div
                  className={`flex gap-2 max-w-[70%] ${message.sender === "user" ? "flex-row-reverse" : "flex-row"}`}
                >
                  <Avatar className="h-8 w-8 mt-1">
                    <AvatarImage
                      src={message.sender === "user" ? profileImage : contactImage || "/placeholder.svg"}
                      alt={message.sender === "user" ? profileName : contactName}
                    />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                      {(message.sender === "user" ? profileName : contactName)
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div
                      className={`rounded-2xl px-4 py-2.5 ${
                        message.sender === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-white/10 text-white border border-white/10"
                      }`}
                    >
                      {message.file && (
                        <div className="mb-2">
                          {message.file.type.startsWith("image/") ? (
                            <img
                              src={message.file.url || "/placeholder.svg"}
                              alt={message.file.name}
                              className="rounded-lg max-w-xs max-h-64 object-cover"
                            />
                          ) : (
                            <div className="flex items-center gap-2 p-3 bg-white/10 rounded-lg">
                              <File className="h-5 w-5" />
                              <span className="text-sm">{message.file.name}</span>
                            </div>
                          )}
                        </div>
                      )}
                      <p className="text-sm leading-relaxed">{message.text}</p>
                    </div>
                    <div
                      className={`flex items-center gap-1 mt-1 ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <span className="text-xs text-white/40">{message.timestamp}</span>
                      {message.sender === "user" && message.status && (
                        <span className="text-white/40">
                          {message.status === "sent" && <Check className="h-3 w-3" />}
                          {message.status === "delivered" && <CheckCheck className="h-3 w-3" />}
                          {message.status === "read" && <CheckCheck className="h-3 w-3 text-blue-400" />}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex gap-2 max-w-[70%]">
                  <Avatar className="h-8 w-8 mt-1">
                    <AvatarImage src={contactImage || "/placeholder.svg"} alt={contactName} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                      {contactName
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-white/10 border border-white/10 rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <span
                        className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="border-t border-white/10 bg-[#111111] p-4">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
            <div className="flex items-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-10 w-10 text-white/70 hover:text-white hover:bg-white/10 shrink-0"
                onClick={() => setShowFileUpload(true)}
              >
                <Paperclip className="h-5 w-5" />
              </Button>
              <div className="flex-1 relative">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-12 py-6 rounded-2xl focus:bg-white/10 focus:border-white/20"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                >
                  <Smile className="h-5 w-5" />
                </Button>
              </div>
              <Button
                type="submit"
                size="icon"
                className="h-10 w-10 bg-blue-600 hover:bg-blue-700 text-white shrink-0 rounded-xl"
                disabled={!newMessage.trim()}
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* File Upload Dialog */}
      <Dialog open={showFileUpload} onOpenChange={setShowFileUpload}>
        <DialogContent className="bg-[#111111] border-white/10 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Upload File</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                dragActive ? "border-blue-500 bg-blue-500/10" : "border-white/20 hover:border-white/40"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                type="file"
                id="file-upload"
                className="hidden"
                onChange={handleFileChange}
                accept="image/*,video/*,.pdf,.doc,.docx,.txt"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-3">
                  <div className="h-16 w-16 rounded-full bg-white/10 flex items-center justify-center">
                    <Upload className="h-8 w-8 text-white/70" />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-1">
                      {selectedFile ? selectedFile.name : "Drop files here or click to browse"}
                    </p>
                    <p className="text-xs text-white/50">Images, videos, documents up to 10MB</p>
                  </div>
                </div>
              </label>
            </div>

            {selectedFile && (
              <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                {selectedFile.type.startsWith("image/") ? (
                  <ImageIcon className="h-8 w-8 text-blue-500" />
                ) : (
                  <File className="h-8 w-8 text-blue-500" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                  <p className="text-xs text-white/50">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                  onClick={() => setSelectedFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 bg-transparent border-white/10 text-white hover:bg-white/5"
                onClick={() => {
                  setShowFileUpload(false)
                  setSelectedFile(null)
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleSendFile}
                disabled={!selectedFile}
              >
                Send File
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Settings Dialog */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="bg-[#111111] border-white/10 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Profile Settings</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="flex flex-col items-center gap-4">
              <Avatar className="h-24 w-24 border-2 border-white/20">
                <AvatarImage src={profileImage || "/placeholder.svg"} alt={profileName} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-2xl">
                  {profileName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <input
                  type="file"
                  id="profile-image-upload"
                  className="hidden"
                  onChange={handleProfileImageChange}
                  accept="image/*"
                />
                <label htmlFor="profile-image-upload">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="bg-transparent border-white/10 text-white hover:bg-white/5"
                    onClick={() => document.getElementById("profile-image-upload")?.click()}
                  >
                    Change Photo
                  </Button>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-name" className="text-sm text-white/70">
                Display Name
              </Label>
              <Input
                id="profile-name"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Enter your name"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:bg-white/10 focus:border-white/20"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-status" className="text-sm text-white/70">
                Status
              </Label>
              <Input
                id="profile-status"
                placeholder="What's on your mind?"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:bg-white/10 focus:border-white/20"
              />
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => setShowProfileSettings(false)}
            >
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
